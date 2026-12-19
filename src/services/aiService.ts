import { GEMINI_MODEL } from "../constants/ai";
import { getApiUrl } from "../utils/apiConfig";

const MAX_RETRIES = 6;
const INITIAL_BACKOFF = 3000;

async function callWithRetry<T>(fn: () => Promise<T>, retries = 0, maxRetries = MAX_RETRIES): Promise<T> {
	try {
		return await fn();
	} catch (err: unknown) {
		const error = err as any;
		const message = String(error.message || "").toLowerCase();
		const status = String(error.status || "");
		
		const isQuotaError = 
			message.includes("429") || 
			message.includes("resource_exhausted") ||
			message.includes("limit exceeded") ||
			message.includes("resource has been exhausted") ||
			message.includes("quota") ||
			message.includes("exhausted") ||
			status.includes("429");
			
		const isHighDemandError = 
			message.includes("high demand") ||
			message.includes("overloaded") ||
			message.includes("unavailable") ||
			message.includes("try again later") ||
			message.includes("503") ||
			status.includes("503");
			
		const isNetworkError = 
			message.includes("failed to fetch") ||
			message.includes("load failed") ||
			message.includes("network error") ||
			message.includes("networkerror") ||
			message.includes("connection closed") ||
			message.includes("err_http2") ||
			message.includes("incomplete") ||
			message.includes("timeout") ||
			message.includes("quá hạn") ||
			message.includes("aborted");

		const isAuthErr = 
			status === "401" ||
			message.includes("api_key_missing") ||
			message.includes("unauthenticated") ||
			message.includes("access_token_type_unsupported") ||
			message.includes("invalid authentication credentials") ||
			message.includes("expected oauth 2 access token");

		if (isAuthErr) {
			throw err;
		}

		if (isQuotaError || isHighDemandError || isNetworkError) {
			if (retries < maxRetries) {
				const isThrottle = isQuotaError || isHighDemandError;
				const delay = isThrottle 
					? Math.min(INITIAL_BACKOFF * Math.pow(2, retries) + (Math.random() * 1000), 60000)
					: Math.min(2000 * (retries + 1), 8000); // Network/timeout errors retry with mild backoff
				console.warn(`[AI Service] ${isQuotaError ? 'Quota exceeded' : isHighDemandError ? 'High demand / Overloaded (503)' : 'Network/timeout error'}. Retrying in ${Math.round(delay)}ms (attempt ${retries + 1}/${maxRetries})...`);
				await new Promise(resolve => setTimeout(resolve, delay));
				return callWithRetry(fn, retries + 1, maxRetries);
			}
			const finalError: any = new Error(
				isQuotaError 
					? "AI_QUOTA_EXHAUSTED" 
					: isHighDemandError 
						? "Hệ thống AI đang quá tải do lượt yêu cầu cao. Vui lòng thử lại sau giây lát." 
						: "Kết nối tới AI bị gián đoạn hoặc quá hạn. Vui lòng thử lại sau giây lát."
			);
			finalError.status = isQuotaError ? 429 : 503;
			throw finalError;
		}
		
		throw err;
	}
}

function isRetryableStreamError(err: any): boolean {
	if (!err) return false;
	const msg = String(err.message || "").toLowerCase();
	const status = Number(err.status || err.statusCode || 0);
	const isAuth =
		status === 401 ||
		msg.includes("api_key_missing") ||
		msg.includes("unauthenticated") ||
		msg.includes("invalid authentication credentials") ||
		msg.includes("expected oauth 2");
	if (isAuth) return false;

	return (
		status === 429 ||
		status === 500 ||
		status === 502 ||
		status === 503 ||
		status === 504 ||
		msg.includes("network error") ||
		msg.includes("networkerror") ||
		msg.includes("failed to fetch") ||
		msg.includes("load failed") ||
		msg.includes("connection closed") ||
		msg.includes("err_http2") ||
		msg.includes("incomplete") ||
		msg.includes("aborted") ||
		msg.includes("timeout") ||
		msg.includes("quá hạn") ||
		msg.includes("high demand") ||
		msg.includes("overloaded") ||
		msg.includes("unavailable") ||
		msg.includes("503") ||
		msg.includes("429") ||
		msg.includes("quota") ||
		msg.includes("không nhận được nội dung")
	);
}

let cachedAI: any = null;
let cachedKey = "";

export const getAI = (): any => {
	let apiKey = "";
	
	try {
		apiKey = (typeof localStorage !== "undefined" ? localStorage.getItem("user_gemini_key") : "") || "";
	} catch (e) {}

	apiKey = (apiKey || "").trim().replace(/[^\x20-\x7E]/g, '');

	if (cachedAI && cachedKey === apiKey) {
		return cachedAI;
	}

	const hasCustomKey = apiKey && apiKey.trim().length > 0;
	const activeMaxRetries = hasCustomKey ? 6 : 5;

	const openStreamResponse = async (params: any, controller: AbortController): Promise<Response> => {
		const connectTimeout = setTimeout(() => controller.abort(), 120000);
		let response: Response;
		try {
			response = await fetch(getApiUrl('/api/ai/stream'), {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				signal: controller.signal,
				body: JSON.stringify({
					apiKey,
					model: params.model,
					contents: params.contents,
					config: params.config
				})
			});
		} finally {
			clearTimeout(connectTimeout);
		}

		if (!response.ok) {
			let errInfo: any = {};
			try {
				errInfo = await response.json();
			} catch (e) {}
			
			let errMsg = errInfo.error || `HTTP error! status: ${response.status}`;
			if (
				response.status === 401 ||
				(typeof errMsg === 'string' && (
					errMsg.includes('API key not valid') ||
					errMsg.includes('API Key not found') ||
					errMsg.includes('API_KEY_INVALID') ||
					errMsg.includes('API_KEY_MISSING') ||
					errMsg.includes('invalid authentication credentials') ||
					errMsg.includes('Expected OAuth 2 access token') ||
					errMsg.includes('UNAUTHENTICATED') ||
					errMsg.includes('login cookie')
				))
			) {
				errMsg = "API_KEY_MISSING";
			}
			
			const error: any = new Error(errMsg);
			error.status = response.status;
			throw error;
		}

		if (!response.body) throw new Error("No response body");
		return response;
	};

	const ai = {
		models: {
			generateContent: async (params: any) => {
				return callWithRetry(async () => {
					const controller = new AbortController();
					const reqTimeout = setTimeout(() => controller.abort(), 180000);
					let response: Response;
					try {
						response = await fetch(getApiUrl('/api/ai/generate'), {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							signal: controller.signal,
							body: JSON.stringify({
								apiKey,
								model: params.model,
								contents: params.contents,
								config: params.config
							})
						});
					} finally {
						clearTimeout(reqTimeout);
					}

					if (!response.ok) {
						let errInfo: any = {};
						try {
							errInfo = await response.json();
						} catch (e) {}
						
						let errMsg = errInfo.error || `HTTP error! status: ${response.status}`;
						if (
							response.status === 401 ||
							(typeof errMsg === 'string' && (
								errMsg.includes('API key not valid') ||
								errMsg.includes('API Key not found') ||
								errMsg.includes('API_KEY_INVALID') ||
								errMsg.includes('API_KEY_MISSING') ||
								errMsg.includes('invalid authentication credentials') ||
								errMsg.includes('Expected OAuth 2 access token') ||
								errMsg.includes('UNAUTHENTICATED') ||
								errMsg.includes('login cookie')
							))
						) {
							errMsg = "API_KEY_MISSING";
						}
						
						const error: any = new Error(errMsg);
						error.status = response.status;
						throw error;
					}

					const data = await response.json();
					return { text: data.text };
				}, 0, activeMaxRetries);
			},
			generateContentStream: async (params: any) => {
				const IDLE_READ_TIMEOUT_MS = 120000;
				const MAX_WAIT_FOR_FIRST_TEXT_MS = 240000;
				const MAX_STREAM_RETRIES = 3;

				const initial = await callWithRetry(async () => {
					const controller = new AbortController();
					const response = await openStreamResponse(params, controller);
					return { response, controller };
				}, 0, activeMaxRetries);

				async function* streamGenerator() {
					let attempt = 0;
					let hasYieldedAnyText = false;
					let currentResponse: Response | null = initial.response;
					let currentController: AbortController = initial.controller;

					while (attempt <= MAX_STREAM_RETRIES) {
						let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
						const decoder = new TextDecoder("utf-8");
						let buffer = "";
						const attemptStartMs = Date.now();

						try {
							if (!currentResponse) {
								currentController = new AbortController();
								currentResponse = await openStreamResponse(params, currentController);
							}
							reader = currentResponse.body!.getReader();

							while (true) {
								const readPromise = reader.read();
								let timer: ReturnType<typeof setTimeout> | null = null;
								const timeoutPromise = new Promise<never>((_, reject) => {
									timer = setTimeout(() => {
										reject(new Error("Kết nối tới AI bị quá hạn (timeout). Vui lòng thử lại."));
									}, IDLE_READ_TIMEOUT_MS);
								});

								let readResult: ReadableStreamReadResult<Uint8Array>;
								try {
									readResult = await Promise.race([readPromise, timeoutPromise]);
								} catch (raceErr) {
									// Prevent unhandled promise rejection if readPromise rejects later during abort/cancel
									readPromise.catch(() => {});
									throw raceErr;
								} finally {
									if (timer) clearTimeout(timer);
								}

								const { done, value } = readResult;
								if (done) {
									buffer += decoder.decode();
								} else {
									buffer += decoder.decode(value, { stream: true });
								}
								
								const lines = buffer.split('\n');
								buffer = done ? "" : (lines.pop() || "");
								
								for (const line of lines) {
									if (line.startsWith('data: ')) {
										const data = line.slice(6).trim();
										if (data === '[DONE]') {
											return;
										}
										if (data) {
											let parsed: any = null;
											try {
												parsed = JSON.parse(data);
											} catch (e) {
												// ignore chunk parse error
											}
											if (parsed) {
												if (parsed.error) {
													let streamErrMsg = parsed.error;
													const lowerStreamErr = String(streamErrMsg).toLowerCase();
													if (
														lowerStreamErr.includes('api key not valid') ||
														lowerStreamErr.includes('api key not found') ||
														lowerStreamErr.includes('api_key_invalid') ||
														lowerStreamErr.includes('api_key_missing') ||
														lowerStreamErr.includes('invalid authentication credentials') ||
														lowerStreamErr.includes('expected oauth 2') ||
														lowerStreamErr.includes('access_token_type_unsupported') ||
														lowerStreamErr.includes('unauthenticated') ||
														lowerStreamErr.includes('unauthorized') ||
														parsed.status === 401
													) {
														streamErrMsg = "API_KEY_MISSING";
													}
													const err: any = new Error(streamErrMsg);
													err.status = (parsed.status === 401 || streamErrMsg === "API_KEY_MISSING") ? 401 : (parsed.status || 500);
													throw err;
												}
												if (parsed.text) {
													hasYieldedAnyText = true;
												}
												yield parsed;
											}
										}
									}
								}

								if (!hasYieldedAnyText && (Date.now() - attemptStartMs) > MAX_WAIT_FOR_FIRST_TEXT_MS) {
									throw new Error("Kết nối tới AI bị quá hạn (timeout). Vui lòng thử lại.");
								}

								if (done) break;
							}

							if (!hasYieldedAnyText) {
								throw new Error("Không nhận được nội dung luận đoán từ AI. Vui lòng bấm thử lại.");
							}
							return;
						} catch (streamErr: any) {
							// Safely abort and cancel current reader without leaking unhandled rejections
							try {
								currentController.abort();
							} catch (_) {}
							if (reader) {
								await reader.cancel().catch(() => {});
							}

							// Only retry transparently if no text has been yielded yet and error is transient
							if (!hasYieldedAnyText && attempt < MAX_STREAM_RETRIES && isRetryableStreamError(streamErr)) {
								attempt++;
								currentResponse = null;
								const retryDelay = Math.min(2000 * attempt, 6000);
								console.warn(`[AI Stream] Transient error before first token (${streamErr?.message || streamErr}). Retrying stream (${attempt}/${MAX_STREAM_RETRIES}) in ${retryDelay}ms...`);
								await new Promise(resolve => setTimeout(resolve, retryDelay));
								continue;
							}

							// Convert opaque browser network errors into a clear Vietnamese message
							const lowerErr = String(streamErr?.message || "").toLowerCase();
							if (
								lowerErr.includes("network error") ||
								lowerErr.includes("networkerror") ||
								lowerErr.includes("failed to fetch") ||
								lowerErr.includes("load failed") ||
								lowerErr.includes("aborted")
							) {
								throw new Error("Kết nối mạng tới máy chủ AI bị gián đoạn. Vui lòng thử lại.");
							}
							throw streamErr;
						} finally {
							if (reader) {
								await reader.cancel().catch(() => {});
								try {
									reader.releaseLock();
								} catch (_) {}
							}
						}
					}
				}
				
				return streamGenerator();
			}
		}
	};

	cachedAI = ai;
	cachedKey = apiKey;
	return ai;
};


