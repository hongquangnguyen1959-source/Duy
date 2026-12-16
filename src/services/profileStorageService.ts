import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db, auth } from "./firebaseService";
import { User } from "firebase/auth";

export interface BaziProfile {
  id: string;
  name: string;
  year: number | string;
  month: number | string;
  day: number | string;
  hour: number | string;
  minute?: number | string;
  gender: "male" | "female";
  isLunar: boolean;
  createdAt: number;
  note?: string;
}

export interface TuViSavedChart {
  id: string;
  name: string;
  day?: number;
  month?: number;
  year?: number;
  solarDate?: string;
  hourStr: string;
  gender: "M" | "F";
  viewingYear?: number;
  note?: string;
  createdAt?: number;
}

const BAZI_STORAGE_KEY = "bazi_profiles";
const TUVI_STORAGE_KEY = "saved_tuvi_charts";

/**
 * Load BaZi profiles from localStorage and optionally sync/merge with Firestore
 */
export async function loadBaziProfiles(user?: User | null): Promise<BaziProfile[]> {
  let localList: BaziProfile[] = [];
  try {
    const raw = localStorage.getItem(BAZI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        localList = parsed;
      }
    }
  } catch (e) {
    console.warn("Failed to read local bazi profiles:", e);
  }

  const currentUser = user !== undefined ? user : auth.currentUser;
  if (!currentUser) {
    return localList;
  }

  try {
    const userRef = doc(db, "users", currentUser.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const cloudProfiles = snap.data()?.bazi_profiles;
      if (Array.isArray(cloudProfiles) && cloudProfiles.length > 0) {
        // Merge cloud and local, avoiding duplicates
        const mergedMap = new Map<string, BaziProfile>();
        cloudProfiles.forEach((p: BaziProfile) => {
          if (p && p.id) mergedMap.set(p.id, p);
        });
        localList.forEach((p: BaziProfile) => {
          if (p && p.id) mergedMap.set(p.id, p);
        });
        const mergedList = Array.from(mergedMap.values());
        // Save back to local storage
        try {
          localStorage.setItem(BAZI_STORAGE_KEY, JSON.stringify(mergedList));
        } catch (e) {}
        return mergedList;
      } else if (localList.length > 0) {
        // Cloud has no profiles but local does, upload to cloud
        await setDoc(
          userRef,
          {
            email: currentUser.email || "",
            bazi_profiles: localList,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    }
  } catch (e) {
    console.warn("Firestore bazi sync failed:", e);
  }

  return localList;
}

/**
 * Save BaZi profiles to localStorage and Firestore
 */
export async function saveBaziProfiles(profiles: BaziProfile[], user?: User | null): Promise<void> {
  try {
    localStorage.setItem(BAZI_STORAGE_KEY, JSON.stringify(profiles));
  } catch (e) {
    console.warn("Failed to write bazi profiles to localStorage:", e);
  }

  const currentUser = user !== undefined ? user : auth.currentUser;
  if (currentUser) {
    try {
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(
        userRef,
        {
          email: currentUser.email || "",
          bazi_profiles: profiles,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (e) {
      console.warn("Failed to save bazi profiles to cloud:", e);
    }
  }
}

/**
 * Load Tu Vi saved charts from localStorage and optionally sync/merge with Firestore
 */
export async function loadTuViCharts(user?: User | null): Promise<TuViSavedChart[]> {
  let localList: TuViSavedChart[] = [];
  try {
    const raw = localStorage.getItem(TUVI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        localList = parsed;
      }
    }
  } catch (e) {
    console.warn("Failed to read local Tu Vi charts:", e);
  }

  const currentUser = user !== undefined ? user : auth.currentUser;
  if (!currentUser) {
    return localList;
  }

  try {
    const userRef = doc(db, "users", currentUser.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const cloudCharts = snap.data()?.tuvi_charts;
      if (Array.isArray(cloudCharts) && cloudCharts.length > 0) {
        const mergedMap = new Map<string, TuViSavedChart>();
        cloudCharts.forEach((c: TuViSavedChart) => {
          if (c && c.id) mergedMap.set(c.id, c);
        });
        localList.forEach((c: TuViSavedChart) => {
          if (c && c.id) mergedMap.set(c.id, c);
        });
        const mergedList = Array.from(mergedMap.values());
        try {
          localStorage.setItem(TUVI_STORAGE_KEY, JSON.stringify(mergedList));
        } catch (e) {}
        return mergedList;
      } else if (localList.length > 0) {
        // Upload local to cloud
        await setDoc(
          userRef,
          {
            email: currentUser.email || "",
            tuvi_charts: localList,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    }
  } catch (e) {
    console.warn("Firestore Tu Vi sync failed:", e);
  }

  return localList;
}

/**
 * Save Tu Vi charts to localStorage and Firestore
 */
export async function saveTuViCharts(charts: TuViSavedChart[], user?: User | null): Promise<void> {
  try {
    localStorage.setItem(TUVI_STORAGE_KEY, JSON.stringify(charts));
  } catch (e) {
    console.warn("Failed to write Tu Vi charts to localStorage:", e);
  }

  const currentUser = user !== undefined ? user : auth.currentUser;
  if (currentUser) {
    try {
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(
        userRef,
        {
          email: currentUser.email || "",
          tuvi_charts: charts,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (e) {
      console.warn("Failed to save Tu Vi charts to cloud:", e);
    }
  }
}

/**
 * Export data to a downloadable JSON file
 */
export function exportDataToJsonFile(data: any, fileName: string) {
  try {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName.endsWith(".json") ? fileName : `${fileName}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (e) {
    console.error("Export failed:", e);
    alert("Không thể xuất file. Vui lòng thử lại!");
  }
}

/**
 * Parse an uploaded JSON file into an array of items
 */
export function readJsonFile(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          resolve(parsed);
        } else if (parsed && typeof parsed === "object") {
          // If wrapped in object like { profiles: [...] } or { charts: [...] }
          const key = Object.keys(parsed).find((k) => Array.isArray(parsed[k]));
          if (key && Array.isArray(parsed[key])) {
            resolve(parsed[key]);
          } else {
            resolve([parsed]);
          }
        } else {
          reject(new Error("Định dạng file không hợp lệ. Phải là file JSON danh sách lá số."));
        }
      } catch (err) {
        reject(new Error("File không đúng định dạng JSON hợp lệ."));
      }
    };
    reader.onerror = () => reject(new Error("Không thể đọc file."));
    reader.readAsText(file, "UTF-8");
  });
}
