import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Lock, Unlock, ZoomIn, ZoomOut, Maximize2, RotateCcw, RotateCw } from "lucide-react";
import { TransformWrapper, TransformComponent } from "./common/ZoomPanView";
import { Que12HaoPhongThuyNha } from "./Que12HaoPhongThuyNha";
import { 
  getPhucDucInterpretation, 
  PHUC_DUC_INTERPRETATIONS, 
  SHORT_NAME_TO_INDEX, 
  BAT_TRACH_MAP,
  beautifyPhucDucText
} from "../services/phucDucData";

const PHUC_DUC_STARS = [
  "Phúc", "Ôn", "Tài", "Bệnh", "Tụng", "Quan",
  "Quý", "Ải", "Trang", "Hưng", "Pháp", "Cuồng",
  "Khẩu", "Tâm", "Điền", "Khốc", "Quả", "Phú",
  "Vong", "Dâm", "Thân", "Hoan", "Bại", "Vượng"
];

const MOUNTAINS_24 = [
  { name: "Tý", num: 3, tri: "010", color: "red" },
  { name: "Quý", num: 8, tri: "010", color: "black" },
  { name: "Sửu", num: 2, tri: "011", color: "black" }, // Sửu 4 -> 2
  { name: "Cấn", num: 9, tri: "100", color: "black" },
  { name: "Dần", num: 4, tri: "101", color: "red" }, // Dần 2 -> 4
  { name: "Giáp", num: 1, tri: "111", color: "red" }, // Giáp 6 -> 1
  { name: "Mão", num: 7, tri: "001", color: "black" },
  { name: "Ất", num: 6, tri: "000", color: "black" }, // Ất 1 -> 6
  { name: "Thìn", num: 8, tri: "010", color: "red" }, // Thìn 2 -> 8
  { name: "Tốn", num: 1, tri: "110", color: "red" },
  { name: "Tỵ", num: 2, tri: "011", color: "black" }, // Tỵ 8 -> 2
  { name: "Bính", num: 3, tri: "100", color: "red" }, // Bính 4 -> 3
  { name: "Ngọ", num: 6, tri: "101", color: "red" },
  { name: "Đinh", num: 4, tri: "011", color: "red" }, // Đinh 3 -> 4
  { name: "Mùi", num: 4, tri: "001", color: "black" }, // Mùi 1 -> 4
  { name: "Khôn", num: 6, tri: "000", color: "black" },
  { name: "Thân", num: 1, tri: "010", color: "black" }, // Thân 4 -> 1
  { name: "Canh", num: 9, tri: "001", color: "red" }, // Canh 8 -> 9
  { name: "Dậu", num: 1, tri: "011", color: "black" },
  { name: "Tân", num: 8, tri: "110", color: "black" }, // Tân 9 -> 8
  { name: "Tuất", num: 3, tri: "101", color: "red" }, // Tuất 2 -> 3
  { name: "Càn", num: 6, tri: "111", color: "red" },
  { name: "Hợi", num: 2, tri: "001", color: "black" }, // Hợi 3 -> 2
  { name: "Nhâm", num: 8, tri: "101", color: "red" },
];

const getPhucDucRotationForMountain = (mountainName: string): number => {
  // Dựa theo màu quẻ dịch của sơn Tọa / sơn lưng nhà:
  // Đỏ -> Dần (60°), Xám bạc -> Tỵ/Tị (150°), Xanh dương -> Thân (240°), Xanh lá -> Hợi (330°)
  if (["Tốn", "Tỵ", "Tị", "Bính", "Ngọ", "Đinh", "Mùi"].includes(mountainName)) {
    return 60; // Dần
  }
  if (["Khôn", "Thân", "Canh", "Dậu", "Tân", "Tuất"].includes(mountainName)) {
    return 150; // Tỵ / Tị
  }
  if (["Càn", "Hợi", "Nhâm", "Tý", "Quý", "Sửu"].includes(mountainName)) {
    return 240; // Thân
  }
  if (["Cấn", "Dần", "Giáp", "Mão", "Ất", "Thìn"].includes(mountainName)) {
    return 330; // Hợi
  }
  return 0;
};

const DIRECTIONS = [
  { name: "Khảm", symbol: "☵", tri: "010" },
  { name: "Cấn", symbol: "☶", tri: "100" },
  { name: "Chấn", symbol: "☳", tri: "001" },
  { name: "Tốn", symbol: "☴", tri: "110" },
  { name: "Ly", symbol: "☲", tri: "101" },
  { name: "Khôn", symbol: "☷", tri: "000" },
  { name: "Đoài", symbol: "☱", tri: "011" },
  { name: "Càn", symbol: "☰", tri: "111" }
];

const NUMBER_OPTIONS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

const TRIGRAM_BITS: Record<string, number> = {
  "1": 0b010, // Khảm
  "2": 0b000, // Khôn
  "3": 0b001, // Chấn
  "4": 0b110, // Tốn
  "6": 0b111, // Càn
  "7": 0b011, // Đoài
  "8": 0b100, // Cấn
  "9": 0b101, // Ly
};

const resolveTrigramValue = (
  val: string,
  centerNum?: string,
  rootCenter?: string
) => {
  if (val === '5') {
    let effectiveCenter = centerNum;
    if (!effectiveCenter || effectiveCenter === '5') {
      effectiveCenter = rootCenter || '5';
    }
    if (['1', '3', '6', '8'].includes(effectiveCenter)) return '8';
    if (['2', '4', '5', '7', '9'].includes(effectiveCenter)) return '2';
  }
  return val;
};

const getCorrespondingCenterNumber = (
  sideIdx: number,
  mainGrid: string[][],
  extraGrid: string[][][]
): string => {
  const rootCenter = mainGrid?.[1]?.[1] || "5";
  const extraCenter = extraGrid?.[1]?.[1]?.[sideIdx];
  if (!extraCenter || extraCenter === "") {
    return rootCenter;
  }
  if (extraCenter === "5") {
    return ["1", "3", "6", "8"].includes(rootCenter) ? "8" : ["2", "4", "5", "7", "9"].includes(rootCenter) ? "2" : "8";
  }
  return extraCenter;
};

const BAT_MON_MAP: Record<string, string> = {
  "1": "PV",
  "2": "TM",
  "3": "TY",
  "4": "LS",
  "6": "SK",
  "7": "NQ",
  "8": "PĐ",
  "9": "HH"
};

const getLabelForNumber = (numStr: string) => {
  if (!numStr) return "";
  if (numStr.includes("1")) return "PV";
  if (numStr.includes("2")) return "TM";
  if (numStr.includes("3")) return "TY";
  if (numStr.includes("4")) return "LS";
  if (numStr.includes("6")) return "SK";
  if (numStr.includes("7")) return "NQ";
  if (numStr.includes("8")) return "PĐ";
  if (numStr.includes("9")) return "HH";
  return "";
};

const DOOR_ATTRIBUTES: Record<string, { color: string; subtitle: string }> = {
  "SK": { color: "text-red-600", subtitle: "Sinh Khí" },
  "PĐ": { color: "text-red-600", subtitle: "Phúc Đức" },
  "PV": { color: "text-red-600", subtitle: "Phục Vị" },
  "TY": { color: "text-red-600", subtitle: "Thiên Y" },
  "TM": { color: "text-slate-900", subtitle: "Tử" },
  "LS": { color: "text-slate-900", subtitle: "Lục Sát" },
  "NQ": { color: "text-slate-900", subtitle: "Ngũ Quỹ" },
  "HH": { color: "text-slate-900", subtitle: "Họa Hại" },
};

const getDoorName = (num: string, centerNum: string, isCenter: boolean) => {
  if (isCenter) return "";
  const finalNum = resolveTrigramValue(num, centerNum);
  return BAT_MON_MAP[finalNum] || "";
};

const getCenterNumberForMountain = (mountainName: string): string => {
  const norm = mountainName.toLowerCase();
  if (["nhâm", "tý", "quý"].includes(norm)) return "1";
  if (["sửu", "cấn", "dần"].includes(norm)) return "8";
  if (["giáp", "mão", "ất"].includes(norm)) return "3";
  if (["thìn", "tốn", "tỵ", "tị"].includes(norm)) return "4";
  if (["bính", "ngọ", "đinh"].includes(norm)) return "9";
  if (["mùi", "khôn", "thân"].includes(norm)) return "2";
  if (["canh", "dậu", "tân"].includes(norm)) return "7";
  if (["tuất", "càn", "hợi"].includes(norm)) return "6";
  return "";
};

const getTrigramDisplay = (
  val: string,
  centerNum?: string
) => {
  const resolvedVal = resolveTrigramValue(val, centerNum);
  const mapping: Record<string, string> = {
    "1": "☵",
    "2": "☷",
    "3": "☳",
    "4": "☴",
    "5": "",
    "6": "☰",
    "7": "☱",
    "8": "☶",
    "9": "☲",
  };
  return resolvedVal ? mapping[resolvedVal] || resolvedVal : "";
};

const getRootPalaceTrigram = (uVal: string, lVal: string) => {
  if (!uVal || !lVal || uVal === "5" || lVal === "5") return "";
  const U = TRIGRAM_BITS[uVal];
  const L = TRIGRAM_BITS[lVal];
  if (U === undefined || L === undefined) return "";
  const diff = U ^ L;
  let rootBits;
  switch (diff) {
    case 0:
    case 1:
    case 3:
    case 7:
      rootBits = U;
      break;
    case 6:
      rootBits = U ^ 1; // 1 is 0b001
      break;
    case 4:
      rootBits = U ^ 3; // 3 is 0b011
      break;
    case 5:
      rootBits = U ^ 2; // 2 is 0b010
      break;
    case 2:
      rootBits = L;
      break;
    default:
      return "";
  }
  for (const [key, val] of Object.entries(TRIGRAM_BITS)) {
    if (val === rootBits) return key;
  }
  return "";
};

const getBatSanTrigram = (uVal: string, lVal: string) => {
  if (!uVal || !lVal || uVal === "5" || lVal === "5") return "";
  const U = TRIGRAM_BITS[uVal];
  const L = TRIGRAM_BITS[lVal];
  if (U === undefined || L === undefined) return "";
  const diff = U ^ L;
  const XOR_TO_BAT_SAN: Record<number, string> = {
    0: "1",
    7: "9",
    2: "7",
    4: "6",
    3: "4",
    5: "3",
    6: "2",
    1: "8",
  };
  return XOR_TO_BAT_SAN[diff] || "";
};

const CustomNumberSelect = ({
  value,
  onChange,
  className,
  displayValue,
  textColorClass,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  displayValue?: string;
  textColorClass?: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [menuPos, setMenuPos] = useState({ bottom: false, right: false });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setMenuPos({
        bottom: rect.top > window.innerHeight / 2,
        right: rect.left > window.innerWidth / 2,
      });
    }
  }, [isOpen]);

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center shrink-0 ${isOpen ? "z-[1000]" : "z-10"}`}
      ref={containerRef}
    >
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full h-full cursor-pointer flex items-center justify-center select-none hover:bg-slate-50 transition-colors ${className || "text-lg md:text-3xl font-black"} ${textColorClass || "text-slate-600"}`}
      >
        {displayValue ?? (value || "\u00A0")}
      </div>

      {isOpen && (
        <div
          className={`absolute ${menuPos.bottom ? "bottom-[100%]" : "top-[100%]"} ${menuPos.right ? "right-0" : "left-0"} bg-white border border-slate-200 rounded-lg shadow-2xl flex flex-col items-center py-1 w-24 md:w-36 z-[9999] overflow-hidden`}
        >
          <div
            className="w-full text-center hover:bg-slate-50 cursor-pointer py-1 border-b border-slate-50 transition-colors"
            onClick={() => {
              onChange("");
              setIsOpen(false);
            }}
          >
            <span className="text-[0.6rem] md:text-lg text-rose-500 font-bold uppercase">
              X
            </span>
          </div>
          <div className="grid grid-cols-2 w-full">
            {NUMBER_OPTIONS.map((opt, i) => (
              <div
                key={i}
                className="cursor-pointer hover:bg-blue-50 active:bg-blue-100 w-full text-center py-2 md:py-4 flex items-center justify-center border-[0.5px] border-slate-50 transition-colors text-lg md:text-3xl font-black text-slate-700"
                onClick={() => {
                  onChange(opt);
                  setIsOpen(false);
                }}
              >
                {opt}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const getMountainNameForCell2Col = (r: number, c: number, cellType: "left" | "topRight" | "bottomRight"): string => {
  if (r === 1 && c === 1) return "";
  if (r === 0 && c === 0) {
    if (cellType === "left") return "tỵ";
    if (cellType === "topRight") return "tốn";
    if (cellType === "bottomRight") return "thìn";
  }
  if (r === 0 && c === 1) {
    if (cellType === "left") return "đinh";
    if (cellType === "topRight") return "ngọ";
    if (cellType === "bottomRight") return "bính";
  }
  if (r === 0 && c === 2) {
    if (cellType === "left") return "thân";
    if (cellType === "topRight") return "khôn";
    if (cellType === "bottomRight") return "mùi";
  }
  if (r === 1 && c === 0) {
    if (cellType === "left") return "ất";
    if (cellType === "topRight") return "mão";
    if (cellType === "bottomRight") return "giáp";
  }
  if (r === 1 && c === 2) {
    if (cellType === "left") return "tân";
    if (cellType === "topRight") return "dậu";
    if (cellType === "bottomRight") return "canh";
  }
  if (r === 2 && c === 0) {
    if (cellType === "left") return "dần";
    if (cellType === "topRight") return "cấn";
    if (cellType === "bottomRight") return "sửu";
  }
  if (r === 2 && c === 1) {
    if (cellType === "left") return "quý";
    if (cellType === "topRight") return "tý";
    if (cellType === "bottomRight") return "nhâm";
  }
  if (r === 2 && c === 2) {
    if (cellType === "left") return "hợi";
    if (cellType === "topRight") return "càn";
    if (cellType === "bottomRight") return "tuất";
  }
  return "";
};

const symbolToBit: Record<string, string> = {
  "☵": "010", "☷": "000", "☳": "100", "☴": "011",
  "☰": "111", "☱": "110", "☶": "001", "☲": "101"
};

interface Compass24Props {
  isReadOnly?: boolean;
  defaultActiveCompassIndex?: number;
  forcedActiveCompassIndex?: number;
  hidePhucDucTab?: boolean;
  hideWrongCompassTab?: boolean;
  hideOuterRing?: boolean;
  hideOuterRingBorder?: boolean;
  redOuterRingBorder?: boolean;
  compactCenterSquare?: boolean;
  showOnlyGrid?: boolean;
  showOnlyCompass?: boolean;
  isPTNha?: boolean;
  forcedRotation?: number;
  forcedPhucDucRotation?: number;
  forcedPhucDucRotation2?: number;
  forcedActivePDLayer?: 1 | 2;
  forcedSelectedSittingMountain?: string;
  forcedSelectedStarIndex?: number | null;
  onStateChange?: (state: {
    activeCompassIndex: number;
    rotation: number;
    phucDucRotation: number;
    phucDucRotation2: number;
    activePDLayer: 1 | 2;
    selectedSittingMountain: string;
    selectedStarIndex: number | null;
  }) => void;
}

export function Compass24({
  isReadOnly = false,
  defaultActiveCompassIndex = 1,
  forcedActiveCompassIndex,
  hidePhucDucTab = false,
  hideWrongCompassTab = false,
  hideOuterRing = false,
  hideOuterRingBorder = false,
  redOuterRingBorder = false,
  compactCenterSquare = false,
  showOnlyGrid = false,
  showOnlyCompass = false,
  isPTNha = false,
  forcedRotation,
  forcedPhucDucRotation,
  forcedPhucDucRotation2,
  forcedActivePDLayer,
  forcedSelectedSittingMountain,
  forcedSelectedStarIndex,
  onStateChange,
}: Compass24Props = {}) {
  const [mountainNumbers, setMountainNumbers] = useState<Record<string, string>>(
    MOUNTAINS_24.reduce((acc, m) => ({ ...acc, [m.name]: m.num.toString() }), {})
  );

  const getPalaceNameForNumber = (num: string, r: number, c: number) => {
    if (num === "5" && !(r === 1 && c === 1)) {
      const center = gridNumberLeftData[1][1];
      const target = ["1", "3", "6", "8"].includes(center) ? "8" : ["2", "4", "7", "9"].includes(center) ? "2" : "5";
      return `5 (${target})`;
    }
    return num;
  };
  
  const initialIndex = (hidePhucDucTab && (defaultActiveCompassIndex === undefined || defaultActiveCompassIndex === 1)) ? 0 : (defaultActiveCompassIndex ?? 1);
  const [activeCompassIndexState, setActiveCompassIndex] = useState(initialIndex);
  let activeCompassIndex = forcedActiveCompassIndex !== undefined ? forcedActiveCompassIndex : activeCompassIndexState;
  if (hidePhucDucTab && activeCompassIndex === 1) activeCompassIndex = 0;
  if (hideWrongCompassTab && activeCompassIndex === 2) activeCompassIndex = 0;

  const zoomScaleRef = useRef(1);

  const [rotationState, setRotation] = useState(-180);
  const rotation = forcedRotation !== undefined ? forcedRotation : rotationState;
  const rotationRef = useRef(rotation);
  rotationRef.current = rotation;

  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const [startAngle, setStartAngle] = useState(0);
  const startAngleRef = useRef(0);
  const [pdStartAngle, setPdStartAngle] = useState(0);
  const pdStartAngleRef = useRef(0);
  const [isLocked, setIsLocked] = useState(false);

  const [phucDucRotationState, setPhucDucRotation] = useState(0);
  const phucDucRotation = forcedPhucDucRotation !== undefined ? forcedPhucDucRotation : phucDucRotationState;
  const phucDucRotationRef = useRef(phucDucRotation);
  phucDucRotationRef.current = phucDucRotation;

  const [phucDucRotation2State, setPhucDucRotation2] = useState(0);
  const phucDucRotation2 = forcedPhucDucRotation2 !== undefined ? forcedPhucDucRotation2 : phucDucRotation2State;
  const phucDucRotation2Ref = useRef(phucDucRotation2);
  phucDucRotation2Ref.current = phucDucRotation2;

  const [isDraggingPhucDuc, setIsDraggingPhucDuc] = useState(false);
  const isDraggingPhucDucRef = useRef(false);
  const [isDraggingPhucDuc2, setIsDraggingPhucDuc2] = useState(false);
  const isDraggingPhucDuc2Ref = useRef(false);
  const [phucDucOnlyDrag, setPhucDucOnlyDrag] = useState(false);
  const phucDucOnlyDragRef = useRef(false);
  phucDucOnlyDragRef.current = phucDucOnlyDrag;
  const lastPointerAngleRef = useRef(0);
  const totalDragAngleRef = useRef(0);

  const [activePDLayerState, setActivePDLayer] = useState<1 | 2>(1);
  const activePDLayer = forcedActivePDLayer !== undefined ? forcedActivePDLayer : activePDLayerState;
  const activePDLayerRef = useRef(activePDLayer);
  activePDLayerRef.current = activePDLayer;

  const [selectedSittingMountainState, setSelectedSittingMountain] = useState<string>("");
  const selectedSittingMountain = forcedSelectedSittingMountain !== undefined ? forcedSelectedSittingMountain : selectedSittingMountainState;

  const [hasManuallyRotatedPhucDuc, setHasManuallyRotatedPhucDuc] = useState(false);
  const [hasManuallyRotatedPhucDuc2, setHasManuallyRotatedPhucDuc2] = useState(false);

  const [selectedStarIndexState, setSelectedStarIndex] = useState<number | null>(null);
  const selectedStarIndex = forcedSelectedStarIndex !== undefined ? forcedSelectedStarIndex : selectedStarIndexState;
  const [clickedMountainIdx, setClickedMountainIdx] = useState<number | null>(null);

  const [incorrectNumbers, setIncorrectNumbers] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("compass_incorrect_numbers");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 24) {
          return parsed;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return new Array(24).fill("");
  });

  useEffect(() => {
    try {
      localStorage.setItem("compass_incorrect_numbers", JSON.stringify(incorrectNumbers));
    } catch (e) {
      console.error(e);
    }
  }, [incorrectNumbers]);

  const [editingMountainIdx, setEditingMountainIdx] = useState<number | null>(null);

  const changeActiveCompassIndex = useCallback((idx: number | ((prev: number) => number)) => {
    let nextVal = typeof idx === "function" ? idx(activeCompassIndex) : idx;
    if (hidePhucDucTab && nextVal === 1) nextVal = 0;
    if (hideWrongCompassTab && nextVal === 2) nextVal = 0;
    setActiveCompassIndex(nextVal);
    if (onStateChange) {
      setTimeout(() => {
        onStateChange({
          activeCompassIndex: nextVal,
          rotation,
          phucDucRotation,
          phucDucRotation2,
          activePDLayer,
          selectedSittingMountain,
          selectedStarIndex,
        });
      }, 0);
    }
  }, [activeCompassIndex, rotation, phucDucRotation, phucDucRotation2, activePDLayer, selectedSittingMountain, selectedStarIndex, onStateChange, hidePhucDucTab, hideWrongCompassTab]);

  const changeRotation = useCallback((rot: number | ((prev: number) => number)) => {
    const nextVal = typeof rot === "function" ? rot(rotation) : rot;
    setRotation(nextVal);
    if (onStateChange) {
      setTimeout(() => {
        onStateChange({
          activeCompassIndex,
          rotation: nextVal,
          phucDucRotation,
          phucDucRotation2,
          activePDLayer,
          selectedSittingMountain,
          selectedStarIndex,
        });
      }, 0);
    }
  }, [activeCompassIndex, rotation, phucDucRotation, phucDucRotation2, activePDLayer, selectedSittingMountain, selectedStarIndex, onStateChange]);

  const changePhucDucRotation = useCallback((rot: number | ((prev: number) => number)) => {
    const nextVal = typeof rot === "function" ? rot(phucDucRotation) : rot;
    setPhucDucRotation(nextVal);
    if (onStateChange) {
      setTimeout(() => {
        onStateChange({
          activeCompassIndex,
          rotation,
          phucDucRotation: nextVal,
          phucDucRotation2,
          activePDLayer,
          selectedSittingMountain,
          selectedStarIndex,
        });
      }, 0);
    }
  }, [activeCompassIndex, rotation, phucDucRotation, phucDucRotation2, activePDLayer, selectedSittingMountain, selectedStarIndex, onStateChange]);

  const changePhucDucRotation2 = useCallback((rot: number | ((prev: number) => number)) => {
    const nextVal = typeof rot === "function" ? rot(phucDucRotation2) : rot;
    setPhucDucRotation2(nextVal);
    if (onStateChange) {
      setTimeout(() => {
        onStateChange({
          activeCompassIndex,
          rotation,
          phucDucRotation,
          phucDucRotation2: nextVal,
          activePDLayer,
          selectedSittingMountain,
          selectedStarIndex,
        });
      }, 0);
    }
  }, [activeCompassIndex, rotation, phucDucRotation, phucDucRotation2, activePDLayer, selectedSittingMountain, selectedStarIndex, onStateChange]);

  const changeActivePDLayer = useCallback((layer: (1 | 2) | ((prev: 1 | 2) => 1 | 2)) => {
    const nextVal = typeof layer === "function" ? layer(activePDLayer) : layer;
    setActivePDLayer(nextVal);
    if (onStateChange) {
      setTimeout(() => {
        onStateChange({
          activeCompassIndex,
          rotation,
          phucDucRotation,
          phucDucRotation2,
          activePDLayer: nextVal,
          selectedSittingMountain,
          selectedStarIndex,
        });
      }, 0);
    }
  }, [activeCompassIndex, rotation, phucDucRotation, phucDucRotation2, activePDLayer, selectedSittingMountain, selectedStarIndex, onStateChange]);

  const changeSelectedSittingMountain = useCallback((m: string | ((prev: string) => string)) => {
    const nextVal = typeof m === "function" ? m(selectedSittingMountain) : m;
    setSelectedSittingMountain(nextVal);
    if (onStateChange) {
      setTimeout(() => {
        onStateChange({
          activeCompassIndex,
          rotation,
          phucDucRotation,
          phucDucRotation2,
          activePDLayer,
          selectedSittingMountain: nextVal,
          selectedStarIndex,
        });
      }, 0);
    }
  }, [activeCompassIndex, rotation, phucDucRotation, phucDucRotation2, activePDLayer, selectedSittingMountain, selectedStarIndex, onStateChange]);

  const changeSelectedStarIndex = useCallback((idx: (number | null) | ((prev: number | null) => number | null)) => {
    const nextVal = typeof idx === "function" ? idx(selectedStarIndex) : idx;
    setSelectedStarIndex(nextVal);
    if (onStateChange) {
      setTimeout(() => {
        onStateChange({
          activeCompassIndex,
          rotation,
          phucDucRotation,
          phucDucRotation2,
          activePDLayer,
          selectedSittingMountain,
          selectedStarIndex: nextVal,
        });
      }, 0);
    }
  }, [activeCompassIndex, rotation, phucDucRotation, phucDucRotation2, activePDLayer, selectedSittingMountain, selectedStarIndex, onStateChange]);

  const getPointerMountainIndex = (rot?: number) => {
    const r = rot !== undefined ? rot : rotation;
    const degree = Math.round((-r % 360 + 360) % 360);
    return Math.floor(((degree + 7.5) % 360) / 15) % 24;
  };

  const getMountainNameAtPointer = (rotValue: number): string => {
    const degree = Math.round((-rotValue % 360 + 360) % 360);
    const index = Math.floor(((degree + 7.5) % 360) / 15);
    return MOUNTAINS_24[index % 24].name;
  };

  const getAlignedStarIndexForMountain = (mountainIdx: number): number => {
    const rot = (activeCompassIndex === 1 && activePDLayer === 1) ? phucDucRotation : phucDucRotation2;
    const shift = Math.round(rot / 15);
    return ((mountainIdx - shift) % 24 + 24) % 24;
  };

  const getAlignedMountainIndexForStar = (starIdx: number): number => {
    const rot = (activeCompassIndex === 1 && activePDLayer === 1) ? phucDucRotation : phucDucRotation2;
    const shift = Math.round(rot / 15);
    return ((starIdx + shift) % 24 + 24) % 24;
  };

  const sittingRotation = useMemo(() => {
    if (activeCompassIndex === 1) {
      if (selectedSittingMountain) {
        const idx = MOUNTAINS_24.findIndex(m => m.name === selectedSittingMountain);
        if (idx !== -1) return -idx * 15;
      }
      return rotation + 180;
    }
    return rotation + 180;
  }, [activeCompassIndex, rotation, selectedSittingMountain]);

  const getPointerStarIndex = () => {
    const mountainIdx = getPointerMountainIndex();
    return getAlignedStarIndexForMountain(mountainIdx);
  };

  const handleStarClick = (e: React.MouseEvent | React.TouchEvent, i: number) => {
    e.stopPropagation();
    if (isReadOnly) return;
    if (hasDraggedRef.current) return;
    changeSelectedStarIndex(i);
    triggerVibration(30);
  };

  const handleMountainClick = (e: React.MouseEvent | React.TouchEvent, i: number) => {
    e.stopPropagation();
    if (isReadOnly) return;
    if (hasDraggedRef.current) return;
    if (activeCompassIndex === 2) {
      setEditingMountainIdx(i);
      triggerVibration(30);
      return;
    }
    if (!isPTNha) {
      setClickedMountainIdx(i);
    }
    if (activeCompassIndex === 1) {
      // In Phuc Duc 2, clicking on a mountain always selects it as "Sitting" (Tọa)
      // và xoay chữ Phúc theo màu quẻ dịch của sơn vừa bấm (như quy tắc Tọa)
      const name = MOUNTAINS_24[i].name;
      const targetPhucRot = getPhucDucRotationForMountain(name);
      setSelectedSittingMountain(name);
      setActivePDLayer(1);
      setSelectedStarIndex(null);
      setHasManuallyRotatedPhucDuc(true);
      phucDucRotationRef.current = targetPhucRot;
      setPhucDucRotation(targetPhucRot);
      if (onStateChange) {
        setTimeout(() => {
          onStateChange({
            activeCompassIndex,
            rotation,
            phucDucRotation: targetPhucRot,
            phucDucRotation2,
            activePDLayer: 1,
            selectedSittingMountain: name,
            selectedStarIndex: null,
          });
        }, 0);
      }
    } else {
      const starIdx = getAlignedStarIndexForMountain(i);
      changeSelectedStarIndex(starIdx);
    }
    triggerVibration(30);
  };

  // Haptic/vibration feedback
  const triggerVibration = (ms = 15) => {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(ms);
      } catch (err) {
        // Ignore iframe sandboxing vibration constraints
      }
    }
  };

  // Monitor mountain changes for haptic tick feedback
  const prevMountainIndexRef = useRef<number>(-1);
  useEffect(() => {
    const r = sittingRotation;
    const degree = Math.round((-r % 360 + 360) % 360);
    const index = Math.floor(((degree + 7.5) % 360) / 15);
    if (index !== prevMountainIndexRef.current) {
      if (prevMountainIndexRef.current !== -1) {
        triggerVibration(15);
      }
      prevMountainIndexRef.current = index;
    }
  }, [sittingRotation]);

  // Monitor Phuc Duc changes for haptic tick feedback
  const prevPhucDucIndexRef = useRef<number>(-1);
  useEffect(() => {
    const rot = activeCompassIndex === 1 && activePDLayer === 1 ? phucDucRotation : phucDucRotation2;
    const degree = Math.round((-rot % 360 + 360) % 360);
    const index = Math.floor(((degree + 7.5) % 360) / 15);
    if (index !== prevPhucDucIndexRef.current) {
      if (prevPhucDucIndexRef.current !== -1) {
        triggerVibration(15);
      }
      prevPhucDucIndexRef.current = index;
    }
  }, [phucDucRotation, phucDucRotation2, activeCompassIndex, activePDLayer]);
  
  const [hexagram, setHexagram] = useState("☰");
  const [isBaguaAutoUpdate, setIsBaguaAutoUpdate] = useState(true);
  
  const getCurrentMountain = useCallback(() => {
    const r = rotation;
    const degree = Math.round((-r % 360 + 360) % 360);
    const index = Math.floor(((degree + 7.5) % 360) / 15);
    return MOUNTAINS_24[index % 24]?.name || "";
  }, [rotation]);

  const getSittingMountain = useCallback(() => {
    if (activeCompassIndex === 1) {
      const r = sittingRotation;
      const degree = Math.round((-r % 360 + 360) % 360);
      const index = Math.floor(((degree + 7.5) % 360) / 15);
      return MOUNTAINS_24[index % 24]?.name || "";
    } else {
      const r = rotation;
      const deg = Math.round((-r % 360 + 360) % 360);
      const oppDeg = (deg + 180) % 360;
      const oppIdx = Math.floor(((oppDeg + 7.5) % 360) / 15);
      return MOUNTAINS_24[oppIdx % 24]?.name || "";
    }
  }, [rotation, sittingRotation, activeCompassIndex]);

  // Quy tắc phi tinh riêng cho tab Phong Thủy Nhà:
  // - Hướng Mùi, Canh, Tuất, Nhâm, Sửu, Giáp, Thìn, Bính là hướng Địa:
  //   + Số nhập trung cung lẻ -> phi tăng (thuận), chẵn -> phi nghịch (giảm)
  //   + Nếu là số 5 -> lấy chẵn lẻ theo số gốc trung cung: gốc lẻ thì 5 tăng, gốc chẵn thì 5 giảm
  // - Các hướng còn lại (Thiên hướng và Nhân hướng):
  //   + Số nhập trung cung lẻ giảm (nghịch), chẵn tăng (thuận)
  //   + Số 5 cũng lấy chẵn lẻ theo số gốc trung cung: gốc lẻ thì 5 giảm, gốc chẵn thì 5 tăng
  const isPositiveFlightPTNha = useCallback((
    mountainName: string,
    numEnteringCenter: number,
    rootCenterNum: number
  ): boolean => {
    const norm = (mountainName || "").toLowerCase().trim();
    const diaHuong = ["mùi", "canh", "tuất", "nhâm", "sửu", "giáp", "thìn", "bính"];
    const isDia = diaHuong.includes(norm);

    // Nếu là số 5 thì lấy chẵn lẽ theo số gốc ở trung cung
    const parityNum = numEnteringCenter === 5 ? rootCenterNum : numEnteringCenter;
    const isOdd = parityNum % 2 !== 0;

    if (isDia) {
      // Hướng Địa: lẻ tăng, chẵn giảm (nghịch)
      return isOdd;
    } else {
      // Các hướng còn lại (Thiên & Nhân): lẻ giảm, chẵn tăng
      return !isOdd;
    }
  }, []);

  // Auto-update hexagram based on rotation
  useEffect(() => {
    if (!isBaguaAutoUpdate) return;
    const mountainName = getCurrentMountain();
    const centerNumStr = getCenterNumberForMountain(mountainName);
    if (centerNumStr) {
      const mapping: Record<string, string> = {
        "1": "☵", // Khảm
        "2": "☷", // Khôn
        "3": "☳", // Chấn
        "4": "☴", // Tốn
        "6": "☰", // Càn
        "7": "☱", // Đoài
        "8": "☶", // Cấn
        "9": "☲", // Ly
      };
      const symbol = mapping[centerNumStr];
      if (symbol && symbol !== hexagram) {
        setHexagram(symbol);
      }
    }
  }, [getCurrentMountain, isBaguaAutoUpdate, hexagram]);
  const [mountainExtras, setMountainExtras] = useState(new Array(24).fill(""));
  
  // Mapping từ symbol sang trigram số (theo bảng Bát Trạch)
  const SYMBOL_TO_NUM: Record<string, number> = {
    "☵": 1, "☷": 2, "☳": 3, "☴": 4, 
    "☰": 6, "☱": 7, "☶": 8, "☲": 9
  };

  // Tra cứu Bát San (mapping số cặp)
  const getBatSan = (bits1: string, bits2: string): string => {
      let diffCount = 0;
      let diffBits = [false, false, false];
      for(let i=0; i<3; i++) {
        if(bits1[i] !== bits2[i]) {
          diffCount++;
          diffBits[i] = true;
        }
      }

      if (diffCount === 0) return "PV"; // Giống cả 3 hào
      if (diffCount === 1) {
          if (diffBits[0]) return "NQ"; // Khác hào 1 (dưới)
          if (diffBits[1]) return "TM"; // Khác hào 2 (giữa)
          if (diffBits[2]) return "SK"; // Khác hào 3 (trên)
      }
      if (diffCount === 2) {
          if (!diffBits[0]) return "TY"; // Khác hào 2,3
          if (!diffBits[1]) return "LS"; // Khác hào 1,3
          if (!diffBits[2]) return "PĐ"; // Khác hào 1,2
      }
      if (diffCount === 3) return "HH"; // Khác cả 3 hào
      return "";
  };

  // Tra cứu Bát San theo yêu cầu người dùng cho 8 hướng
  const getBatSanUser = (bits1: string, bits2: string): string => {
    let xorValue = 0;
    for(let i=0; i<3; i++) {
      if(bits1[i] !== bits2[i]) {
        xorValue |= (1 << i);
      }
    }
    const XOR_TO_LABEL: Record<number, string> = {
        0: "PV", // Giống cả 3 hào
        1: "HH", // Khác hào 1 (dưới)
        2: "TM", // Khác hào 2 (giữa)
        4: "SK", // Khác hào 3 (trên)
        3: "TY", // Khác hào 1, 2
        5: "LS", // Khác hào 1, 3
        6: "NQ", // Khác hào 2, 3
        7: "PĐ"  // Khác cả 3 hào
    };
    return XOR_TO_LABEL[xorValue] || "";
  };

  useEffect(() => {
      if (!hexagram) {
          setMountainExtras(Array(24).fill(""));
          return;
      }
      
      const centerBits = symbolToBit[hexagram];
      if (!centerBits) {
          setMountainExtras(Array(24).fill(""));
          return;
      }

      const results = MOUNTAINS_24.map((m) => {
          // Reverse m.tri to fix reversed trigram identification
          const reversedTri = m.tri.split('').reverse().join('');
          return getBatSan(centerBits, reversedTri);
      });
      setMountainExtras(results);
  }, [hexagram]);
  
  const [showRightTrigrams, setShowRightTrigrams] = useState(false);
  const [gridExtraData, setGridExtraData] = useState<string[][][]>(
    Array(3).fill(null).map(() => Array(3).fill(null).map(() => Array(4).fill("")))
  );
  const [gridNumberLeftData, setGridNumberLeftData] = useState<string[][]>(
    Array(3).fill(null).map(() => Array(3).fill(""))
  );
  const [showRightTrigrams2, setShowRightTrigrams2] = useState(false);
  const [activeGridMode, setActiveGridMode] = useState<"2col" | "4col">("2col");
  
  const compassRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeCompassIndex === 1 && !selectedSittingMountain) {
      const targetM = getMountainNameAtPointer(rotation + 180);
      if (targetM !== selectedSittingMountain) {
        changeSelectedSittingMountain(targetM);
      }
    }
  }, [activeCompassIndex, rotation, selectedSittingMountain, changeSelectedSittingMountain]);

  useEffect(() => {
    if (!isDraggingPhucDuc && !hasManuallyRotatedPhucDuc) {
      // Lưng nhà nằm phía đối diện dấu tam giác màu đỏ (mặt tiền / rotation)
      const backMountain = getMountainNameAtPointer(rotation + 180);
      const targetOffset = getPhucDucRotationForMountain(backMountain);
      if (targetOffset !== phucDucRotation) {
        changePhucDucRotation(targetOffset);
      }
    }
  }, [rotation, isDraggingPhucDuc, hasManuallyRotatedPhucDuc, activeCompassIndex, phucDucRotation, changePhucDucRotation]);

  useEffect(() => {
    if (!isDraggingPhucDuc2 && !hasManuallyRotatedPhucDuc2 && activeCompassIndex === 1) {
      const backMountain = getMountainNameAtPointer(rotation + 180);
      const targetOffset = getPhucDucRotationForMountain(backMountain);
      if (targetOffset !== phucDucRotation2) {
        changePhucDucRotation2(targetOffset);
      }
    }
  }, [rotation, isDraggingPhucDuc2, hasManuallyRotatedPhucDuc2, activeCompassIndex, phucDucRotation2, changePhucDucRotation2]);

  // Sync center and all 24-mountain grid numbers (flying star) and flight patterns
  useEffect(() => {
    if (activeCompassIndex === 1) {
      // In Dual Mode (activeCompassIndex === 1):
      // - Grid 1 (Hướng) is based on rotation (Facing mountain)
      // - Grid 2 (Tọa) is based on sittingRotation (Sitting mountain) 
      // HOWEVER: The main grid (center number/hexagram) for BOTH grids follows the Facing mountain (m1).
      
      const r1 = rotation;
      const deg1 = Math.round((-r1 % 360 + 360) % 360);
      const idx1 = Math.floor(((deg1 + 7.5) % 360) / 15);
      const m1 = MOUNTAINS_24[idx1 % 24]?.name || "";
      
      const r2 = sittingRotation;
      const deg2 = Math.round((-r2 % 360 + 360) % 360);
      const idx2 = Math.floor(((deg2 + 7.5) % 360) / 15);
      const m2 = MOUNTAINS_24[idx2 % 24]?.name || "";

      if (m1 && m2) {
        updateGridDataFromMountain(m1, m2, setGridNumberLeftData, setGridExtraData);
      }
    } else {
            // Standard sync for all modes: Grid 1 follows rotation (Facing)
      const r = rotation;
      const deg = Math.round((-r % 360 + 360) % 360);
      const idx = Math.floor(((deg + 7.5) % 360) / 15);
      const m = MOUNTAINS_24[idx % 24]?.name || "";
      
      const oppDeg = (deg + 180) % 360;
      const oppIdx = Math.floor(((oppDeg + 7.5) % 360) / 15);
      const oppM = MOUNTAINS_24[oppIdx % 24]?.name || "";
      
      if (m && oppM) {
        updateGridDataFromMountain(m, oppM, setGridNumberLeftData, setGridExtraData);
      }
    }
  }, [rotation, sittingRotation, activeCompassIndex]);

  const updateGridDataFromMountain = (
    facingM: string, 
    sittingM: string,
    setMainGrid: React.Dispatch<React.SetStateAction<string[][]>>,
    setExtraGrid: React.Dispatch<React.SetStateAction<string[][][]>>
  ) => {
    const centerNumStr = getCenterNumberForMountain(facingM);
    if (!centerNumStr) return;
    
    const centerNum = parseInt(centerNumStr, 10);
    const normF = facingM.toLowerCase();
    const normS = sittingM.toLowerCase();
    const PALACE_SEQUENCE = [[2, 2], [1, 2], [2, 0], [0, 1], [2, 1], [0, 2], [1, 0], [0, 0]];
    
    // Calculate Main Grid
    const positiveMountains = ["tuất", "càn", "nhâm", "tý", "dần", "giáp", "thìn", "tốn", "bính", "ngọ", "thân", "canh"];
    const isPositive = isPTNha
      ? isPositiveFlightPTNha(facingM, centerNum, centerNum)
      : positiveMountains.includes(normF);

    const newMainGrid = [["", "", ""], ["", "", ""], ["", "", ""]];
    newMainGrid[1][1] = centerNumStr;
    for (let i = 1; i <= 8; i++) {
      const [pr, pc] = PALACE_SEQUENCE[i - 1];
      const val = isPositive ? (centerNum + i - 1) % 9 + 1 : (centerNum - i + 9 - 1) % 9 + 1;
      newMainGrid[pr][pc] = val.toString();
    }

    setMainGrid(prev => {
      const isSame = prev.every((row, rIdx) => row.every((val, cIdx) => val === newMainGrid[rIdx][cIdx]));
      return isSame ? prev : newMainGrid.map(row => [...row]);
    });

    // Calculate Extra Grid (Phi Tinh flight)
    // Find srcRow, srcCol from sittingM (Sơn)
    let srcRow = -1; let srcCol = -1;
    if (["nhâm", "tý", "quý"].includes(normS)) { srcRow = 2; srcCol = 1; }
    else if (["sửu", "cấn", "dần"].includes(normS)) { srcRow = 2; srcCol = 0; }
    else if (["giáp", "mão", "ất"].includes(normS)) { srcRow = 1; srcCol = 0; }
    else if (["thìn", "tốn", "tỵ", "tị"].includes(normS)) { srcRow = 0; srcCol = 0; }
    else if (["bính", "ngọ", "đinh"].includes(normS)) { srcRow = 0; srcCol = 1; }
    else if (["mùi", "khôn", "thân"].includes(normS)) { srcRow = 0; srcCol = 2; }
    else if (["canh", "dậu", "tân"].includes(normS)) { srcRow = 1; srcCol = 2; }
    else if (["tuất", "càn", "hợi"].includes(normS)) { srcRow = 2; srcCol = 2; }

    // Find srcRowN, srcColN from facingM (Hướng)
    let srcRowN = -1; let srcColN = -1;
    if (["nhâm", "tý", "quý"].includes(normF)) { srcRowN = 2; srcColN = 1; }
    else if (["sửu", "cấn", "dần"].includes(normF)) { srcRowN = 2; srcColN = 0; }
    else if (["giáp", "mão", "ất"].includes(normF)) { srcRowN = 1; srcColN = 0; }
    else if (["thìn", "tốn", "tỵ", "tị"].includes(normF)) { srcRowN = 0; srcColN = 0; }
    else if (["bính", "ngọ", "đinh"].includes(normF)) { srcRowN = 0; srcColN = 1; }
    else if (["mùi", "khôn", "thân"].includes(normF)) { srcRowN = 0; srcColN = 2; }
    else if (["canh", "dậu", "tân"].includes(normF)) { srcRowN = 1; srcColN = 2; }
    else if (["tuất", "càn", "hợi"].includes(normF)) { srcRowN = 2; srcColN = 2; }

    if (srcRow !== -1 && srcRowN !== -1) {
      const positiveFlightMountains = ["càn", "hợi", "nhâm", "cấn", "dần", "giáp", "tốn", "tị", "tỵ", "bính", "khôn", "thân", "canh"];

      const startM = newMainGrid[srcRow][srcCol];
      const startN = newMainGrid[srcRowN][srcColN];
      const sM = parseInt(startM, 10);
      const sN = parseInt(startN, 10);

      const isFacingPosFlight = isPTNha
        ? isPositiveFlightPTNha(facingM, sN, centerNum)
        : positiveFlightMountains.includes(normF);
      const isSittingPosFlight = isPTNha
        ? isPositiveFlightPTNha(sittingM, sM, centerNum)
        : positiveFlightMountains.includes(normS);
      
      setExtraGrid(prev => {
        const newExtra = prev.map(r => r.map(c => [...c]));
        
        if (!isNaN(sN)) newExtra[1][1][0] = startN;
        if (!isNaN(sM)) newExtra[1][1][1] = startM;

        for (let i = 1; i <= 8; i++) {
          const [pr, pc] = PALACE_SEQUENCE[i - 1];
          if (!isNaN(sN)) {
            newExtra[pr][pc][0] = (isFacingPosFlight ? (sN + i - 1) % 9 + 1 : (sN - i + 9 - 1) % 9 + 1).toString();
          }
          if (!isNaN(sM)) {
            newExtra[pr][pc][1] = (isSittingPosFlight ? (sM + i - 1) % 9 + 1 : (sM - i + 9 - 1) % 9 + 1).toString();
          }
        }
        const isSame = prev.every((row, ri) => row.every((cell, ci) => cell.every((v, si) => v === newExtra[ri][ci][si])));
        return isSame ? prev : newExtra;
      });
    }
  };

  const getDisplayValueForMountain = (name: string): string => {
    const lowerName = name.toLowerCase();
    let rawVal = "";
    const isMajor = ["tỵ", "đinh", "thân", "ất", "tân", "dần", "quý", "hợi"].includes(lowerName);

    // COMPASS RING: Always use Grid 1 (Hướng) values in Phuc Duc modes
    // because "marked ones don't project stars to outer ring" means Tọa stars 
    // shouldn't overwrite the Hướng stars on the compass sectors.
    const isPd2Mode = activeCompassIndex === 2;
    const targetMainGrid = gridNumberLeftData;
    const targetExtraGrid = gridExtraData;

    switch (lowerName) {
      // row 0, col 0
      case "thìn": rawVal = targetExtraGrid[0][0][1]; break;
      case "tốn": rawVal = targetExtraGrid[0][0][0]; break;
      case "tỵ": rawVal = targetMainGrid[0][0]; break;
      // row 0, col 1
      case "bính": rawVal = targetExtraGrid[0][1][1]; break;
      case "ngọ": rawVal = targetExtraGrid[0][1][0]; break;
      case "đinh": rawVal = targetMainGrid[0][1]; break;
      // row 0, col 2
      case "mùi": rawVal = targetExtraGrid[0][2][1]; break;
      case "khôn": rawVal = targetExtraGrid[0][2][0]; break;
      case "thân": rawVal = targetMainGrid[0][2]; break;
      // row 1, col 0
      case "giáp": rawVal = targetExtraGrid[1][0][1]; break;
      case "mão": rawVal = targetExtraGrid[1][0][0]; break;
      case "ất": rawVal = targetMainGrid[1][0]; break;
      // row 1, col 2
      case "canh": rawVal = targetExtraGrid[1][2][1]; break;
      case "dậu": rawVal = targetExtraGrid[1][2][0]; break;
      case "tân": rawVal = targetMainGrid[1][2]; break;
      // row 2, col 0
      case "sửu": rawVal = targetExtraGrid[2][0][1]; break;
      case "cấn": rawVal = targetExtraGrid[2][0][0]; break;
      case "dần": rawVal = targetMainGrid[2][0]; break;
      // row 2, col 1
      case "nhâm": rawVal = targetExtraGrid[2][1][1]; break;
      case "tý": rawVal = targetExtraGrid[2][1][0]; break;
      case "quý": rawVal = targetMainGrid[2][1]; break;
      // row 2, col 2
      case "tuất": rawVal = targetExtraGrid[2][2][1]; break;
      case "càn": rawVal = targetExtraGrid[2][2][0]; break;
      case "hợi": rawVal = targetMainGrid[2][2]; break;
      default: rawVal = "";
    }
    
    if (isMajor) {
      if (rawVal === "5") {
        const centerNum = targetMainGrid[1][1];
        const target = ["1", "3", "6", "8"].includes(centerNum) ? "8" : ["2", "4", "5", "7", "9"].includes(centerNum) ? "2" : "8";
        return `5 (${target})`;
      }
      return rawVal;
    }

    if (!isMajor) {
      if (rawVal === "5") {
        const isSide0 = ["tốn", "ngọ", "khôn", "mão", "dậu", "cấn", "tý", "càn"].includes(lowerName);
        const sideIdx = isSide0 ? 0 : 1;
        const centerNum = getCorrespondingCenterNumber(sideIdx, targetMainGrid, targetExtraGrid);
        return resolveTrigramValue(rawVal, centerNum);
      }
      return rawVal;
    }
    
    return rawVal;
  };

  const calculateDegree = (e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) => {
    if (!compassRef.current) return 0;
    const rect = compassRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    let clientX = 0;
    let clientY = 0;
    if ('touches' in e) {
      const touch = (e.touches && e.touches.length > 0) 
        ? e.touches[0] 
        : (e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0] : null);
      if (touch) {
        clientX = touch.clientX;
        clientY = touch.clientY;
      } else {
        return 0; // Prevent crash when there are no touches
      }
    } else {
      clientX = (e as MouseEvent).clientX;
      clientY = (e as MouseEvent).clientY;
    }

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    return angle;
  };

  const changeRotationRef = useRef(changeRotation);
  changeRotationRef.current = changeRotation;
  const changePhucDucRotationRef = useRef(changePhucDucRotation);
  changePhucDucRotationRef.current = changePhucDucRotation;
  const changePhucDucRotation2Ref = useRef(changePhucDucRotation2);
  changePhucDucRotation2Ref.current = changePhucDucRotation2;
  const changeSelectedStarIndexRef = useRef(changeSelectedStarIndex);
  changeSelectedStarIndexRef.current = changeSelectedStarIndex;

  const stepActivePhucDucRing = (deltaDeg: number) => {
    if (isLocked || activeCompassIndex !== 1) return;
    changeSelectedStarIndex(null);
    if (activePDLayer === 1) {
      setHasManuallyRotatedPhucDuc(true);
      const nextRot = Math.round((phucDucRotationRef.current + deltaDeg) / 15) * 15;
      phucDucRotationRef.current = nextRot;
      changePhucDucRotation(nextRot);
    } else {
      setHasManuallyRotatedPhucDuc2(true);
      const nextRot = Math.round((phucDucRotation2Ref.current + deltaDeg) / 15) * 15;
      phucDucRotation2Ref.current = nextRot;
      changePhucDucRotation2(nextRot);
    }
    triggerVibration(15);
  };

  const alignPhucToMountainIndex = (mountainIdx: number) => {
    if (isLocked || activeCompassIndex !== 1) return;
    changeSelectedStarIndex(null);
    const targetRot = mountainIdx * 15;
    if (activePDLayer === 1) {
      setHasManuallyRotatedPhucDuc(true);
      phucDucRotationRef.current = targetRot;
      changePhucDucRotation(targetRot);
    } else {
      setHasManuallyRotatedPhucDuc2(true);
      phucDucRotation2Ref.current = targetRot;
      changePhucDucRotation2(targetRot);
    }
    triggerVibration(15);
  };

  const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (activeCompassIndex === 2) return; // Disable dragging in "La Bàn Đánh Dấu Sai"
    if (isLocked) return;
    if (!compassRef.current) return;

    // Allow multi-touch for pinch-to-zoom
    if ('touches' in e && e.touches && e.touches.length > 1) {
      return;
    }

    hasDraggedRef.current = false;
    totalDragAngleRef.current = 0;

    const rect = compassRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let clientX = 0;
    let clientY = 0;
    if ('touches' in e) {
      const touch = (e.touches && e.touches.length > 0) 
        ? e.touches[0] 
        : (e.changedTouches && e.changedTouches.length > 0 ? e.changedTouches[0] : null);
      if (!touch) return;
      clientX = touch.clientX;
      clientY = touch.clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const radius = rect.width / 2;

    // Do not initiate drag if tapping inside the stationary center hexagram button
    if (distance < radius * 0.14) {
      return;
    }

    // Generous outer tolerance so grabbing the Phuc Duc rim on mobile always registers cleanly
    const maxActiveRadius = activeCompassIndex === 1
      ? (hideOuterRing ? radius * 0.96 : radius * 1.12)
      : (hideOuterRing ? radius * 0.88 : radius * 1.04);
    if (distance > maxActiveRadius) {
      return;
    }

    // Prevent parent ZoomPanView / browser from hijacking single-finger rotation
    e.stopPropagation();

    const angle = calculateDegree(e);
    lastPointerAngleRef.current = angle;

    const targetEl = e.target as HTMLElement | null;
    const hitPhucDucEl = Boolean(targetEl?.closest?.('[data-phuc-duc-ring="true"]'));

    // Touching any Phuc Duc star, outer ring band (>= 0.58 * radius), or when "Chỉ xoay Vòng Phúc Đức" is enabled
    const shouldRotatePhucDuc =
      activeCompassIndex === 1 &&
      (phucDucOnlyDragRef.current || hitPhucDucEl || distance >= radius * 0.58);

    if (shouldRotatePhucDuc) {
      if (activePDLayerRef.current === 1) {
        setIsDraggingPhucDuc(true);
        isDraggingPhucDucRef.current = true;
        setHasManuallyRotatedPhucDuc(true);
        const start = angle - phucDucRotationRef.current;
        setPdStartAngle(start);
        pdStartAngleRef.current = start;
      } else {
        setIsDraggingPhucDuc2(true);
        isDraggingPhucDuc2Ref.current = true;
        setHasManuallyRotatedPhucDuc2(true);
        const start = angle - phucDucRotation2Ref.current;
        setPdStartAngle(start);
        pdStartAngleRef.current = start;
      }
      return;
    }

    isDraggingRef.current = true;
    startAngleRef.current = angle - rotationRef.current;
    setIsDragging(true);
    setStartAngle(angle - rotationRef.current);
  };

  const isAnyDragging = isDragging || isDraggingPhucDuc || isDraggingPhucDuc2;

  useEffect(() => {
    if (!isAnyDragging) return;

    const onPointerMove = (e: MouseEvent | TouchEvent) => {
      // Cancel drag immediately if user switches to a 2-finger pinch gesture
      if ('touches' in e && e.touches && e.touches.length > 1) {
        isDraggingRef.current = false;
        isDraggingPhucDucRef.current = false;
        isDraggingPhucDuc2Ref.current = false;
        setIsDragging(false);
        setIsDraggingPhucDuc(false);
        setIsDraggingPhucDuc2(false);
        return;
      }

      if (
        isDraggingRef.current ||
        isDraggingPhucDucRef.current ||
        isDraggingPhucDuc2Ref.current
      ) {
        if (e.cancelable) {
          e.preventDefault();
        }
        const angle = calculateDegree(e);
        let delta = angle - lastPointerAngleRef.current;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        lastPointerAngleRef.current = angle;

        totalDragAngleRef.current += Math.abs(delta);
        if (totalDragAngleRef.current > 4) {
          hasDraggedRef.current = true;
          changeSelectedStarIndexRef.current(null);
        }

        if (isDraggingPhucDucRef.current) {
          const nextRot = phucDucRotationRef.current + delta;
          phucDucRotationRef.current = nextRot;
          changePhucDucRotationRef.current(nextRot);
        } else if (isDraggingPhucDuc2Ref.current) {
          const nextRot = phucDucRotation2Ref.current + delta;
          phucDucRotation2Ref.current = nextRot;
          changePhucDucRotation2Ref.current(nextRot);
        } else if (isDraggingRef.current) {
          const nextRot = rotationRef.current + delta;
          rotationRef.current = nextRot;
          changeRotationRef.current(nextRot);
        }
      }
    };

    const onPointerUp = () => {
      if (isDraggingPhucDucRef.current) {
        const snapped = Math.round(phucDucRotationRef.current / 15) * 15;
        phucDucRotationRef.current = snapped;
        changePhucDucRotationRef.current(snapped);
      }
      if (isDraggingPhucDuc2Ref.current) {
        const snapped = Math.round(phucDucRotation2Ref.current / 15) * 15;
        phucDucRotation2Ref.current = snapped;
        changePhucDucRotation2Ref.current(snapped);
      }
      isDraggingRef.current = false;
      isDraggingPhucDucRef.current = false;
      isDraggingPhucDuc2Ref.current = false;
      setIsDragging(false);
      setIsDraggingPhucDuc(false);
      setIsDraggingPhucDuc2(false);
    };

    window.addEventListener('mousemove', onPointerMove, { passive: false });
    window.addEventListener('mouseup', onPointerUp);
    window.addEventListener('touchmove', onPointerMove, { passive: false });
    window.addEventListener('touchend', onPointerUp);
    window.addEventListener('touchcancel', onPointerUp);

    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
      window.removeEventListener('touchcancel', onPointerUp);
    };
  }, [isAnyDragging]);

  if (isReadOnly) {
    return (
      <div className="flex flex-col items-center justify-center p-0 w-full animate-in fade-in duration-500">
        {/* Simple title for the read-only compass */}
        <div className="mb-4 text-xs sm:text-sm text-red-700 font-extrabold uppercase tracking-widest flex items-center gap-1.5 bg-red-50 px-4 py-2 rounded-full border border-red-200 shadow-sm">
          <span>❌ La Bàn Đánh Dấu Sai (Khóa Xoay / Đồng Bộ)</span>
        </div>
        
        <div className="relative w-full max-w-full overflow-hidden flex flex-col items-center justify-center p-0">
          <div className="relative w-[100vw] h-[100vw] sm:w-[480px] sm:h-[480px] md:w-[600px] md:h-[600px] lg:w-[640px] lg:h-[640px] mx-auto select-none my-2 sm:my-4">
            
            {/* Hexagram Input field - Center of Compass (STATIONARY but disabled/readOnly) */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
              <button
                disabled={true}
                className="w-14 h-14 border-2 border-amber-800 rounded-lg flex items-center justify-center bg-white shadow-lg pointer-events-none"
                title="Quẻ hiện tại"
              >
                {(() => {
                  if (!hexagram) return <span className="text-slate-400 font-bold text-xs uppercase">Chọn</span>;
                  const found = DIRECTIONS.find(d => d.symbol === hexagram);
                  if (!found) return <span className="text-red-600 text-3xl font-extrabold">{hexagram}</span>;
                  return (
                    <div className="flex flex-col gap-[3px] w-[30px] items-center justify-center">
                      {found.tri.split('').map((line, lineIdx) => (
                        <div key={lineIdx} className="flex gap-[3px] w-full items-center justify-center">
                          {line === '1' ? (
                            <div className="h-[4px] w-full bg-red-600 rounded-sm"></div>
                          ) : (
                            <>
                              <div className="h-[4px] w-[45%] bg-red-600 rounded-sm"></div>
                              <div className="h-[4px] w-[45%] bg-red-600 rounded-sm ml-auto"></div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </button>
            </div>

            {/* Rotatable Compass - set style exact as original to match direction 100%! */}
            <div 
              className="absolute inset-[8px] sm:inset-0 rounded-full border-2 border-amber-800 shadow-2xl bg-[#FFFDF5] pointer-events-none"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              {/* 360 Degree Scale */}
              <svg className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox={hideOuterRing ? "-200 -200 400 400" : "-240 -240 480 480"}>
                {/* Base Circle backgrounds for the rings */}
                <circle cx="0" cy="0" r={hideOuterRing ? 100 : 230} fill="#fefaf0" fillOpacity="0.8" />
                <circle cx="0" cy="0" r={40} fill="#ffffff" />

                {Array.from({ length: 360 }).map((_, i) => {
                  const isBig = i % 10 === 0;
                  const isMed = i % 5 === 0;
                  const tickLength = isBig ? 12 : isMed ? 7 : 4;
                  return (
                    <g key={i} transform={`rotate(${i})`}>
                      <line 
                        x1="0" y1="-198" 
                        x2="0" y2={-198 + tickLength} 
                        stroke="#92400e" 
                        strokeWidth={isBig ? 1.5 : 0.75} 
                        opacity={isBig ? 1 : 0.5} 
                      />
                      {isBig && (
                        <text 
                          x="0" y="-174" 
                          textAnchor="middle" 
                          fontSize="12" 
                          fill="#92400e" 
                          fontWeight="bold"
                        >
                          {i}°
                        </text>
                      )}
                    </g>
                  );
                })}
                
                {/* Outer 24-segment ring */}
                {!hideOuterRing && (
                  <>
                    <circle cx="0" cy="0" r="230" fill="none" stroke="#92400e" strokeWidth="1" />
                    {Array.from({ length: 24 }).map((_, i) => {
                      const mountain = MOUNTAINS_24[i];
                      const displayVal = getDisplayValueForMountain(mountain.name);
                      const label = getLabelForNumber(displayVal);
                      const isRed = ["SK", "PĐ", "PV", "TY"].includes(label);
                      const textColor = isRed ? "#dc2626" : "#1e293b";
                      
                      return (
                        <g key={`tick-${i}`} transform={`rotate(${i * 15 - 7.5})`}>
                          <line 
                            x1="0" y1="-198" 
                            x2="0" y2="-230"
                            stroke="#92400e"
                            strokeWidth="1"
                          />
                          {displayVal && (
                            <g transform="rotate(7.5)">
                              <text 
                                x="0" 
                                y="-218" 
                                textAnchor="middle" 
                                fontSize="13" 
                                fill={textColor} 
                                fontWeight="bold"
                              >
                                {displayVal}
                              </text>
                              {label && (
                                <text 
                                  x="0" 
                                  y="-205" 
                                  textAnchor="middle" 
                                  fontSize="11.5" 
                                  fill={textColor} 
                                  fontWeight="bold"
                                >
                                  {label}
                                </text>
                              )}
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>

              {/* Inner circles */}
              <div className="absolute top-[7%] bottom-[7%] left-[7%] right-[7%] rounded-full border border-amber-300 pointer-events-none"></div>
              {activeCompassIndex === 1 && (
                <div 
                  className="absolute rounded-full border border-amber-300/60 pointer-events-none transition-all duration-300"
                  style={{ 
                    top: '12%', 
                    bottom: '12%', 
                    left: '12%', 
                    right: '12%' 
                  }}
                ></div>
              )}

              <div className={`absolute ${activeCompassIndex === 1 ? 'top-[30%] bottom-[30%] left-[30%] right-[30%]' : 'top-[25%] bottom-[25%] left-[25%] right-[25%]'} rounded-full border border-amber-700 transition-all duration-300 pointer-events-none`}></div>
              <div className="absolute top-[40%] bottom-[40%] left-[40%] right-[40%] rounded-full border border-amber-400 shadow-inner transition-all duration-300 pointer-events-none"></div>
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-amber-800 shadow-md pointer-events-none"></div>
              
              {/* Phuc Duc Rings */}
              {activeCompassIndex === 1 && PHUC_DUC_STARS.map((star, i) => {
                const angle = (i * 360) / 24;
                const isSelected = selectedStarIndex !== null 
                  ? i === selectedStarIndex 
                  : i === getPointerStarIndex();
                
                const isDualMode = true;
                const currentPhucDucRotation = (activeCompassIndex === 1 && activePDLayer === 1) ? phucDucRotation : phucDucRotation2;
                const topPos = "7%";
                const heightVal = "43%";
                const radiusPercent = "11.6%";

                return (
                  <div
                    key={`pd-${i}`}
                    className="absolute left-1/2 w-0 origin-bottom z-10 pointer-events-none"
                    style={{ top: topPos, height: heightVal, transform: `rotate(${angle + currentPhucDucRotation}deg)` }}
                  >
                    {/* Separator lines */}
                    <div className="absolute left-0 top-0 w-[1px] h-full origin-bottom pointer-events-none" style={{ transform: `rotate(7.5deg)` }}>
                      <div className="w-full bg-amber-400/40" style={{ height: radiusPercent }}></div>
                    </div>
                    
                    {/* Star Content */}
                    <div 
                      className="absolute left-1/2 -translate-x-1/2 top-0 flex flex-col items-center justify-start h-[30%] w-[32px] pointer-events-none"
                      style={{ paddingTop: '6px' }}
                    >
                      <div className={`uppercase tracking-tighter text-center leading-[1.1] px-1 py-[1.5px] rounded-sm transition-all pointer-events-none ${
                        isSelected ? "bg-amber-100 ring-2 ring-amber-500/80 font-black z-30" : ""
                      } ${
                        star === "Phúc" 
                          ? "text-[12px] sm:text-[14px] md:text-[16px] font-black text-red-600" 
                          : "text-[10px] sm:text-[12px] md:text-[13px]" + (["Tài", "Quan", "Quý", "Trang", "Hưng", "Tâm", "Điền", "Phú", "Thân", "Hoan", "Vượng"].includes(star) ? " font-black text-red-600" : " font-bold text-slate-900")
                      }`}>
                        {star.split(' ').map((word, wIdx) => (
                          <span key={wIdx} className="block">{word}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* 24 Mountains */}
              {MOUNTAINS_24.map((mountain, i) => {
                const angle = (i * 360) / 24;
                const isPd = activeCompassIndex === 1;
                
                const isPointer = i === getPointerMountainIndex();
                const isManualSitting = (activeCompassIndex === 1) && mountain.name === selectedSittingMountain;
                
                const isSelected = selectedStarIndex !== null
                  ? getAlignedMountainIndexForStar(selectedStarIndex) === i
                  : isPointer;

                let textColor = mountain.color === 'red' ? (isPd ? 'text-red-700' : 'text-red-600') : (isPd ? 'text-slate-800' : 'text-slate-800');
                let bgColor = mountain.color === 'red' ? 'bg-red-600' : 'bg-slate-800';
                
                if (isManualSitting) {
                  textColor = "text-amber-900";
                } else if (['Càn', 'Hợi', 'Nhâm', 'Tý', 'Quý', 'Sửu'].includes(mountain.name)) {
                  textColor = isPd ? 'text-blue-800' : 'text-blue-600';
                  bgColor = 'bg-blue-600';
                } else if (['Cấn', 'Dần', 'Giáp', 'Mão', 'Ất', 'Thìn'].includes(mountain.name)) {
                  textColor = isPd ? 'text-green-800' : 'text-green-600';
                  bgColor = 'bg-green-600';
                } else if (['Tốn', 'Tỵ', 'Tị', 'Bính', 'Ngọ', 'Đinh', 'Mùi'].includes(mountain.name)) {
                  textColor = isPd ? 'text-red-700' : 'text-red-600';
                  bgColor = 'bg-red-600';
                } else if (['Khôn', 'Thân', 'Canh', 'Dậu', 'Tân', 'Tuất'].includes(mountain.name)) {
                  textColor = isPd ? 'text-slate-700' : 'text-slate-500';
                  bgColor = 'bg-slate-500';
                }
                
                const isPDMode = false;
                const isPD2Mode = activeCompassIndex === 1;
                const topPercent = isPD2Mode ? 12 : (hideOuterRing ? 7 : 14.5);
                const heightPercent = 50 - topPercent;
                const sepHeight = isPD2Mode ? '47.4%' : (hideOuterRing ? '42%' : '44%');

                return (
                  <div
                    key={mountain.name}
                    className={`absolute left-1/2 w-0 origin-bottom pointer-events-none ${isPD2Mode ? 'z-50' : 'z-30'}`}
                    style={{ top: `${topPercent}%`, height: `${heightPercent}%`, transform: `rotate(${angle}deg)` }}
                  >
                    {/* Separator lines for 24 mountains */}
                    <div className="absolute left-0 top-0 w-[1px] h-full origin-bottom pointer-events-none" style={{ transform: `rotate(7.5deg)` }}>
                      <div className="w-full bg-amber-400/60" style={{ height: sepHeight }}></div>
                    </div>
                    
                    <div 
                      className="absolute left-1/2 -translate-x-1/2 top-0 flex flex-col items-center justify-start pt-[3px] md:pt-[5px] h-full w-[36px] pointer-events-none"
                    >
                      {/* Incorrect Number Badge on Outer Ring */}
                      {activeCompassIndex === 2 && (
                        <div 
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingMountainIdx(i);
                          }}
                          className={`absolute -top-7 left-1/2 -translate-x-1/2 min-w-[20px] h-5 px-1 rounded-full border flex items-center justify-center text-[10px] font-black tracking-tighter transition-all cursor-pointer pointer-events-auto z-50 ${
                            incorrectNumbers[i] 
                              ? "bg-red-600 border-red-700 text-white scale-115 shadow-md shadow-red-500/30 ring-1 ring-red-300 animate-in zoom-in-50 duration-200" 
                              : "bg-white/95 border-red-300 text-red-600 hover:bg-red-50 hover:scale-110"
                          }`}
                          title={`Nhập số cho Sơn ${mountain.name}`}
                        >
                          {incorrectNumbers[i] || "+"}
                        </div>
                      )}

                      <div 
                        onClick={(e) => {
                          if (activeCompassIndex === 2) {
                            e.stopPropagation();
                            setEditingMountainIdx(i);
                          }
                        }}
                        className={`${(isPDMode || isPD2Mode) ? 'text-[11px] sm:text-[14px] md:text-[16px] font-bold' : 'text-[13px] sm:text-[17px] md:text-[21px] font-black'} tracking-tighter ${textColor} mb-0 md:mb-0.5 px-1 py-[1px] rounded-sm transition-all ${
                          activeCompassIndex === 2 
                            ? "pointer-events-auto cursor-pointer hover:bg-red-50/80 hover:text-red-700 active:scale-95 border border-dashed border-red-300/60" 
                            : "pointer-events-none"
                        } ${
                          isManualSitting ? "bg-amber-100 ring-[5px] ring-[#5d3a1a] scale-110 shadow-xl font-black z-50 text-amber-950" :
                          isSelected ? "bg-amber-100 ring ring-amber-500/80 scale-95 shadow-sm font-black z-40" : ""
                        }`}
                      >
                        {mountain.name}
                      </div>
                      
                      {/* Trigram drawing */}
                      <div className="flex flex-col gap-[2px] sm:gap-[3px] md:gap-[4px] mb-[1px] opacity-90 pt-0 pb-1 pointer-events-none">
                        {mountain.tri.split('').map((line, lineIdx) => (
                          <div key={lineIdx} className="flex gap-[3px] md:gap-[4px] w-[18px] sm:w-[22px] md:w-[26px] pointer-events-none">
                            {line === '1' ? (
                              <div className={`h-[3px] sm:h-[4px] md:h-[5px] w-full pointer-events-none ${bgColor}`}></div>
                            ) : (
                              <>
                                <div className={`h-[3px] sm:h-[4px] md:h-[5px] w-[45%] pointer-events-none ${bgColor}`}></div>
                                <div className={`h-[3px] sm:h-[4px] md:h-[5px] w-[45%] pointer-events-none ${bgColor} ml-auto`}></div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Display circle for Bat San (Calculated) */}
                      <div className="-mt-1 flex items-center justify-center pointer-events-none">
                        <div
                          className={`w-5 h-5 rounded-sm border border-amber-500 flex items-center justify-center font-bold shadow-sm text-[8px] pointer-events-none ${
                            ['SK', 'TY', 'PĐ', 'PV'].includes(mountainExtras[i])
                              ? "bg-red-500 text-white"
                              : "bg-white/90 text-amber-900"
                          }`}
                        >
                            {mountainExtras[i]}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* 8 Directions Ring */}
              {DIRECTIONS.map((dir, i) => {
                const angle = (i * 360) / 8;
                const isPDMode = false;
                const isPD2Mode = activeCompassIndex === 1;
                const topPercent = isPD2Mode ? (hideOuterRing ? 30 : 32) : (hideOuterRing ? 25 : 30);
                const heightPercent = 50 - topPercent;
                const sepHeight = isPD2Mode ? '70%' : (hideOuterRing ? '60%' : '65%');
                
                return (
                  <div
                    key={dir.name}
                    className="absolute left-1/2 w-0 origin-bottom text-amber-900 pointer-events-none"
                    style={{ 
                      top: `${topPercent}%`, 
                      height: `${heightPercent}%`, 
                      transform: `rotate(${angle}deg)`
                    }}
                  >
                    {/* Direction separators */}
                    <div className="absolute left-0 top-0 w-[1px] h-full origin-bottom pointer-events-none" style={{ transform: `rotate(22.5deg)` }}>
                      <div className="w-full bg-amber-500/40" style={{ height: sepHeight }}></div>
                    </div>

                    <div className={`absolute left-1/2 -translate-x-1/2 ${isPDMode || isPD2Mode ? 'top-[4%]' : 'top-[8%]'} flex flex-col items-center justify-center pointer-events-none`}>
                      {/* Direction Name */}
                      <span className={`font-black text-amber-950 uppercase tracking-tight pointer-events-none ${isPDMode || isPD2Mode ? 'text-[9.5px] sm:text-[11.5px] md:text-[13px] mb-0.5' : 'text-[11.5px] sm:text-[14.5px] md:text-[17px] mb-1'}`}>
                        {dir.name}
                      </span>

                      {/* Bat San Label for 8 directions */}
                      {hexagram && (
                        <div className="mb-0 pointer-events-none">
                          <div className={`px-1.5 py-0.5 rounded-sm border border-amber-500/30 flex items-center justify-center font-bold shadow-sm text-[9px] pointer-events-none ${
                            ['SK', 'TY', 'PĐ', 'PV'].includes(getBatSanUser(symbolToBit[hexagram] || "", dir.tri.split('').reverse().join('')))
                              ? "bg-red-500 text-white border-red-400"
                              : "bg-white/90 text-amber-900"
                          }`}>
                            {getBatSanUser(symbolToBit[hexagram] || "", dir.tri.split('').reverse().join(''))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Red Fixed Pointer Arrow on top - perfectly aligned with the rotatable compass bounds */}
            <div className="absolute inset-[8px] sm:inset-0 rounded-full border-2 border-transparent pointer-events-none z-10">
              <svg className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox={hideOuterRing ? "-200 -200 400 400" : "-240 -240 480 480"}>
                <polygon 
                  points="0,-231 -8,-247 8,-247" 
                  fill="red" 
                  className="drop-shadow-md"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center p-0 w-full">
      {/* Compass Selection Tabs */}
      <div className="flex bg-amber-100/50 p-1 rounded-xl mb-6 shadow-inner border border-amber-200/50 flex-wrap justify-center">
        <button 
          onClick={() => changeActiveCompassIndex(0)} 
          className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeCompassIndex === 0 ? 'bg-white text-amber-800 shadow-sm' : 'text-amber-700/60 hover:text-amber-800'}`}
        >
          24 Sơn
        </button>
        {!hidePhucDucTab && (
          <button 
            onClick={() => changeActiveCompassIndex(1)} 
            className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeCompassIndex === 1 ? 'bg-white text-amber-800 shadow-sm' : 'text-amber-700/60 hover:text-amber-800'}`}
          >
            Phúc Đức Tọa Hướng
          </button>
        )}
        {!hideWrongCompassTab && (
          <button 
            onClick={() => changeActiveCompassIndex(2)} 
            className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeCompassIndex === 2 ? 'bg-white text-red-700 shadow-sm font-black animate-pulse' : 'text-amber-700/60 hover:text-amber-800'}`}
          >
            La Bàn Đánh Dấu Sai
          </button>
        )}
      </div>

      {activeCompassIndex === 1 && (
        <div className="flex flex-col items-center gap-2.5 mb-4 w-full max-w-[540px] px-2 animate-in fade-in slide-in-from-top-2">
          <div className="flex gap-3 bg-amber-50 p-1.5 rounded-2xl border border-amber-200">
            <button
              onClick={() => changeActivePDLayer(2)}
              className={`px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                activePDLayer === 2 
                  ? "bg-amber-700 text-white shadow-md shadow-amber-300" 
                  : "bg-white text-amber-800 hover:bg-amber-50"
              }`}
            >
              Hướng: {getMountainNameAtPointer(rotation)}
            </button>
            <button
              onClick={() => changeActivePDLayer(1)}
              className={`px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                activePDLayer === 1 
                  ? "bg-amber-600 text-white shadow-md shadow-amber-200" 
                  : "bg-white text-amber-700 hover:bg-amber-50"
              }`}
            >
              Tọa: {selectedSittingMountain || getMountainNameAtPointer(rotation + 180)}
            </button>
          </div>

          {/* Thanh xoay nhanh & khóa xoay riêng Vòng Phúc Đức */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 bg-white/95 px-2.5 py-2 rounded-2xl border border-amber-200/90 shadow-sm">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => setPhucDucOnlyDrag((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50 ${
                phucDucOnlyDrag
                  ? "bg-red-600 text-white shadow-sm ring-2 ring-red-200"
                  : "bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
              }`}
              title="Bật để chạm bất kỳ đâu trên la bàn cũng chỉ xoay Vòng Phúc Đức, không xoay nhầm 24 Sơn"
            >
              {phucDucOnlyDrag ? "Đang khóa la bàn · Xoay Phúc Đức" : "Chỉ xoay Vòng Phúc Đức"}
            </button>

            <div className="flex items-center gap-1 bg-amber-50/80 p-1 rounded-xl border border-amber-200/80">
              <button
                type="button"
                disabled={isLocked}
                onClick={() => stepActivePhucDucRing(-15)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-amber-100 active:scale-95 text-amber-900 text-[11px] font-bold border border-amber-200/80 transition-all cursor-pointer disabled:opacity-50"
                title="Xoay Vòng Phúc Đức ngược chiều kim đồng hồ 1 sơn (-15°)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>-1 sơn</span>
              </button>

              <label className="inline-flex items-center gap-1 px-1.5 text-[11px] font-bold text-amber-950">
                <span className="text-red-700">Phúc:</span>
                <select
                  disabled={isLocked}
                  value={getAlignedMountainIndexForStar(0)}
                  onChange={(e) => alignPhucToMountainIndex(Number(e.target.value))}
                  className="bg-white border border-amber-300 rounded-md px-1.5 py-1 text-[11px] font-black text-amber-950 outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer disabled:opacity-50"
                  aria-label="Chọn sơn đặt sao Phúc"
                >
                  {MOUNTAINS_24.map((m, idx) => (
                    <option key={m.name} value={idx}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                disabled={isLocked}
                onClick={() => stepActivePhucDucRing(15)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-amber-100 active:scale-95 text-amber-900 text-[11px] font-bold border border-amber-200/80 transition-all cursor-pointer disabled:opacity-50"
                title="Xoay Vòng Phúc Đức cùng chiều kim đồng hồ 1 sơn (+15°)"
              >
                <span>+1 sơn</span>
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {((activePDLayer === 1 && hasManuallyRotatedPhucDuc) ||
              (activePDLayer === 2 && hasManuallyRotatedPhucDuc2)) && (
              <button
                type="button"
                disabled={isLocked}
                onClick={() => {
                  if (activePDLayer === 1) {
                    setHasManuallyRotatedPhucDuc(false);
                  } else {
                    setHasManuallyRotatedPhucDuc2(false);
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
                title="Tự động căn lại Vòng Phúc Đức theo sơn lưng nhà (đối diện mũi tên đỏ)"
              >
                Tự động
              </button>
            )}
          </div>
        </div>
      )}

      {!showOnlyGrid && (
        <>
          {/* Zoom / Pinch Control Info Badge */}
          {activeCompassIndex === 2 ? (
            <div className="mb-4 text-xs sm:text-sm text-red-700 font-extrabold uppercase tracking-widest flex items-center gap-1.5 bg-red-50/80 backdrop-blur-sm px-4 py-2 rounded-full border border-red-200 shadow-sm animate-in fade-in duration-300">
              <span>❌ La Bàn Đánh Dấu Sai (Khóa Xoay / Đồng Bộ)</span>
            </div>
          ) : (
            <div className="mb-2 text-[10px] sm:text-xs text-amber-800/60 font-black uppercase tracking-widest flex items-center gap-1.5 opacity-80">
              <span>✨ Dùng 2 ngón tay hoặc cuộn chuột để phóng to/thu nhỏ la bàn {isLocked ? "| Kéo để di chuyển (pan)" : "| Khóa để kéo (pan) di chuyển"}</span>
            </div>
          )}

          <div className="relative w-full max-w-full overflow-hidden flex flex-col items-center justify-center p-0">
        <TransformWrapper
          onTransform={(ref) => {
            zoomScaleRef.current = ref.state.scale;
          }}
          panning={{ disabled: !isLocked }}
          wheel={{ disabled: false }}
          pinch={{ disabled: false }}
          doubleClick={{ disabled: true }}
          initialScale={1}
          minScale={0.7}
          maxScale={4}
        >
          {({ zoomIn, zoomOut, resetTransform }) => (
            <>
              {/* Floating Zoom Controls Removed */}

              <TransformComponent 
                wrapperClassName="!w-full !h-full flex items-center justify-center pointer-events-auto"
                contentClassName="flex items-center justify-center pointer-events-auto"
              >
                <div 
                  className={`relative ${
                    hideOuterRing 
                      ? "w-[80vw] h-[80vw] sm:w-[420px] sm:h-[420px] md:w-[500px] md:h-[500px] lg:w-[540px] lg:h-[540px]" 
                      : "w-[92vw] h-[92vw] sm:w-[480px] sm:h-[480px] md:w-[600px] md:h-[600px] lg:w-[640px] lg:h-[640px]"
                  } mx-auto select-none my-2 sm:my-4`}
                  style={{ touchAction: "pan-y" }}
                >
        {/* Fixed outer compass parts or background can go here */}
        
        {/* Hexagram Input field - Center of Compass (STATIONARY) */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
            <button
              disabled={activeCompassIndex === 2}
              onClick={() => {
                const menu = document.getElementById("trigram-menu");
                if (menu) menu.classList.toggle("hidden");
              }}
              className={`${
                compactCenterSquare
                  ? "w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 border-[1.5px] rounded-md shadow-md"
                  : "w-14 h-14 border-2 rounded-lg shadow-lg"
              } flex items-center justify-center bg-white transition-all ${
                activeCompassIndex === 2 
                  ? "border-red-600 pointer-events-none cursor-not-allowed" 
                  : "border-amber-800 focus:outline-none focus:ring-2 focus:ring-amber-500 hover:bg-amber-50 active:scale-95"
              }`}
              title={activeCompassIndex === 2 ? "La bàn đánh dấu sai" : "Chọn quẻ"}
            >
              {(() => {
                if (!hexagram) return <span className={`text-slate-400 font-bold ${compactCenterSquare ? "text-[9px] sm:text-[10px]" : "text-xs"} uppercase`}>Chọn</span>;
                const found = DIRECTIONS.find(d => d.symbol === hexagram);
                if (!found) return <span className={`text-red-600 ${compactCenterSquare ? "text-lg sm:text-xl" : "text-3xl"} font-extrabold`}>{hexagram}</span>;
                return (
                  <div className={`flex flex-col ${compactCenterSquare ? "gap-[2px] w-[18px] sm:w-[22px]" : "gap-[3px] w-[30px]"} items-center justify-center`}>
                    {found.tri.split('').map((line, lineIdx) => (
                      <div key={lineIdx} className={`flex ${compactCenterSquare ? "gap-[1.5px]" : "gap-[3px]"} w-full items-center justify-center`}>
                        {line === '1' ? (
                          <div className={`${compactCenterSquare ? "h-[2.5px] sm:h-[3px]" : "h-[4px]"} w-full bg-red-600 rounded-sm`}></div>
                        ) : (
                          <>
                            <div className={`${compactCenterSquare ? "h-[2.5px] sm:h-[3px]" : "h-[4px]"} w-[45%] bg-red-600 rounded-sm`}></div>
                            <div className={`${compactCenterSquare ? "h-[2.5px] sm:h-[3px]" : "h-[4px]"} w-[45%] bg-red-600 rounded-sm ml-auto`}></div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </button>
            <div 
              id="trigram-menu" 
              className="hidden absolute left-1/2 -translate-x-1/2 top-full mt-3 bg-white border-[3px] border-[#92400e] rounded-3xl shadow-[0_15px_30px_rgba(0,0,0,0.15)] p-5 flex flex-col gap-4 w-[280px] sm:w-[320px] z-50 animate-in fade-in zoom-in-95 duration-150 text-amber-950 font-sans"
            >
              <div className="flex items-center justify-between border-b border-amber-100 pb-3">
                <span className="text-base sm:text-lg font-black text-amber-950 tracking-wider uppercase">Chọn Quẻ</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsBaguaAutoUpdate(!isBaguaAutoUpdate)}
                    className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase transition-all flex items-center gap-1.5 shadow-sm border ${
                      isBaguaAutoUpdate 
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <div className={`w-1.5 h-1.5 rounded-full ${isBaguaAutoUpdate ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
                    Auto {isBaguaAutoUpdate ? 'Bật' : 'Tắt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHexagram("");
                      setIsBaguaAutoUpdate(false);
                      document.getElementById("trigram-menu")?.classList.add("hidden");
                    }}
                    className="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-rose-600 text-[9px] font-black uppercase transition-all duration-150 flex items-center justify-center gap-1 active:scale-95 shadow-sm border border-red-100"
                    title="Không chọn quẻ nào"
                  >
                    Bỏ ✕
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3 sm:gap-4 justify-items-center">
                {DIRECTIONS.map((dir) => (
                  <button
                    key={dir.name}
                    type="button"
                    onClick={() => {
                      setHexagram(dir.symbol);
                      setIsBaguaAutoUpdate(false);
                      document.getElementById("trigram-menu")?.classList.add("hidden");
                    }}
                    className="w-12 h-14 sm:w-14 sm:h-16 flex flex-col items-center justify-between py-2 border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 rounded-xl text-center shadow-sm transition-all duration-150 hover:scale-105 active:scale-95"
                    title={`Quẻ ${dir.name}`}
                  >
                    <div className="flex flex-col gap-[2.5px] w-[24px]">
                      {dir.tri.split('').map((line, lineIdx) => (
                        <div key={lineIdx} className="flex gap-[2px] w-full items-center justify-center">
                          {line === '1' ? (
                            <div className="h-[3px] w-full bg-red-600 rounded-sm"></div>
                          ) : (
                            <>
                              <div className="h-[3px] w-[45%] bg-red-600 rounded-sm"></div>
                              <div className="h-[3px] w-[45%] bg-red-600 rounded-sm ml-auto"></div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                    <span className="text-[10px] sm:text-xs font-black text-red-600 tracking-wider">
                      {dir.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          
        {/* Rotatable Compass */}
        <div 
          ref={compassRef}
          className={`absolute inset-[8px] sm:inset-0 rounded-full border-2 shadow-2xl bg-[#FFFDF5] ${(!isDragging && !isDraggingPhucDuc && !isDraggingPhucDuc2) ? 'transition-all duration-300' : ''} ${
            activeCompassIndex === 2 
              ? "border-red-600 shadow-red-200/50 cursor-not-allowed" 
              : hideOuterRingBorder || redOuterRingBorder
                ? "border-transparent cursor-grab active:cursor-grabbing"
                : "border-amber-800 cursor-grab active:cursor-grabbing"
          }`}
          style={{ 
            transform: `rotate(${rotation}deg)`,
            clipPath: "circle(50% at 50% 50%)",
            touchAction: (isLocked || activeCompassIndex === 2) ? "pan-y" : "none"
          }}
          onMouseDown={handlePointerDown}
          onTouchStart={handlePointerDown}
        >
          {/* 360 Degree Scale */}
          <svg className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox={hideOuterRing ? "-200 -200 400 400" : "-240 -240 480 480"}>
            {/* Base Circle backgrounds for the rings */}
            <circle cx="0" cy="0" r={hideOuterRing ? 100 : 238} fill="#fefaf0" fillOpacity="0.8" />
            
            {/* Background colors for 8 directions when Bát San is good */}
            {activeCompassIndex === 0 && hexagram && DIRECTIONS.map((dir, i) => {
              return null;
            })}

            <circle cx="0" cy="0" r={compactCenterSquare ? 28 : 40} fill="#ffffff" />

            {Array.from({ length: 360 }).map((_, i) => {
              const isBig = i % 10 === 0;
              const isMed = i % 5 === 0;
              const tickLength = isBig ? 12 : isMed ? 7 : 4;
              return (
                <g key={i} transform={`rotate(${i})`}>
                  <line 
                    x1="0" y1="-202" 
                    x2="0" y2={-202 + tickLength} 
                    stroke="#92400e" 
                    strokeWidth={isBig ? 1.5 : 0.75} 
                    opacity={isBig ? 1 : 0.5} 
                  />
                  {isBig && (
                    <text 
                      x="0" y="-183" 
                      textAnchor="middle" 
                      fontSize="11" 
                      fill="#92400e" 
                      fontWeight="bold"
                    >
                      {i}°
                    </text>
                  )}
                </g>
              );
            })}
            
            {/* Outer 24-segment ring */}
            {!hideOuterRing && (
              <>
                {redOuterRingBorder ? (
                  <circle cx="0" cy="0" r="238" fill="none" stroke="#dc2626" strokeWidth="2.5" />
                ) : !hideOuterRingBorder ? (
                  <circle cx="0" cy="0" r="238" fill="none" stroke="#92400e" strokeWidth="1" />
                ) : null}
                {Array.from({ length: 24 }).map((_, i) => {
                  const mountain = MOUNTAINS_24[i];
                  const displayVal = getDisplayValueForMountain(mountain.name);
                  const label = getLabelForNumber(displayVal);
                  const isRed = ["SK", "PĐ", "PV", "TY"].includes(label);
                  const textColor = isRed ? "#dc2626" : "#1e293b";
                  
                  return (
                    <g key={`tick-${i}`} transform={`rotate(${i * 15 - 7.5})`}>
                      {redOuterRingBorder ? (
                        <line 
                          x1="0" y1="-202" 
                          x2="0" y2="-238"
                          stroke="#fca5a5"
                          strokeWidth="0.75"
                          strokeOpacity="0.6"
                        />
                      ) : !hideOuterRingBorder ? (
                        <line 
                          x1="0" y1="-202" 
                          x2="0" y2="-238"
                          stroke="#92400e"
                          strokeWidth="1"
                        />
                      ) : (
                        <line 
                          x1="0" y1="-202" 
                          x2="0" y2="-238"
                          stroke="#fcd34d"
                          strokeWidth="0.5"
                          strokeOpacity="0.4"
                        />
                      )}
                      {displayVal && (
                        <g transform="rotate(7.5)">
                          <text 
                            x="0" 
                            y="-224" 
                            textAnchor="middle" 
                            fontSize="13.5" 
                            fill={textColor} 
                            fontWeight="bold"
                          >
                            {displayVal}
                          </text>
                          {label && (
                            <text 
                              x="0" 
                              y="-209" 
                              textAnchor="middle" 
                              fontSize="12" 
                              fill={textColor} 
                              fontWeight="bold"
                            >
                              {label}
                            </text>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}
              </>
            )}
          </svg>

          {/* Inner circles */}
          <div className={`absolute rounded-full border border-amber-300 pointer-events-none ${hideOuterRing ? 'top-[7%] bottom-[7%] left-[7%] right-[7%]' : 'top-[11.5%] bottom-[11.5%] left-[11.5%] right-[11.5%]'}`}></div>
          {activeCompassIndex === 1 && (
            <div 
              className="absolute rounded-full border border-amber-300/60 pointer-events-none transition-all duration-300"
              style={{ 
                top: hideOuterRing ? '13.5%' : '16.5%', 
                bottom: hideOuterRing ? '13.5%' : '16.5%', 
                left: hideOuterRing ? '13.5%' : '16.5%', 
                right: hideOuterRing ? '13.5%' : '16.5%' 
              }}
            ></div>
          )}

          <div className={`absolute ${activeCompassIndex === 1 ? (hideOuterRing ? 'top-[26%] bottom-[26%] left-[26%] right-[26%]' : 'top-[28.8%] bottom-[28.8%] left-[28.8%] right-[28.8%]') : (hideOuterRing ? 'top-[26%] bottom-[26%] left-[26%] right-[26%]' : 'top-[31.5%] bottom-[31.5%] left-[31.5%] right-[31.5%]')} rounded-full border border-amber-700/80 transition-all duration-300 pointer-events-none`}></div>
          <div className="absolute top-[41.5%] bottom-[41.5%] left-[41.5%] right-[41.5%] rounded-full border border-amber-400 shadow-inner transition-all duration-300 pointer-events-none"></div>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-amber-800 shadow-md pointer-events-none"></div>
          

          {/* Phuc Duc Rings */}
          {activeCompassIndex === 1 && PHUC_DUC_STARS.map((star, i) => {
            const angle = (i * 360) / 24;
            const isSelected = selectedStarIndex !== null 
              ? i === selectedStarIndex 
              : i === getPointerStarIndex();
            
            const currentRotation = (activeCompassIndex === 1 && activePDLayer === 1) ? phucDucRotation : phucDucRotation2;
            const topPos = hideOuterRing ? "7.5%" : "12%";
            const heightVal = hideOuterRing ? "42.5%" : "38%";
            const radiusPercent = hideOuterRing ? "14%" : "17.5%";

            return (
              <div
                key={`pd-${i}`}
                className={`absolute left-1/2 w-0 origin-bottom z-[60] ${(!isDraggingPhucDuc && !isDraggingPhucDuc2) ? 'transition-transform duration-150 ease-out' : ''}`}
                style={{ top: topPos, height: heightVal, transform: `rotate(${angle + currentRotation}deg)` }}
              >
                {/* Separator lines */}
                <div className="absolute left-0 top-0 w-[1px] h-full origin-bottom pointer-events-none" style={{ transform: `rotate(7.5deg)` }}>
                  <div className="w-full bg-amber-400/40" style={{ height: radiusPercent }}></div>
                </div>
                
                {/* Star Content - generous grab hitbox so touching any Phuc Duc star always rotates the Phuc Duc ring */}
                <div 
                  data-phuc-duc-ring="true"
                  className={`absolute left-1/2 -translate-x-1/2 top-0 flex flex-col items-center justify-start ${hideOuterRing ? "h-[14%]" : "h-[12%]"} w-[44px] cursor-grab active:cursor-grabbing touch-none`}
                  style={{ paddingTop: '3px' }}
                  onClick={(e) => handleStarClick(e, i)}
                >
                  <div className={`uppercase tracking-tighter text-center leading-[1.05] px-0.5 py-[1px] rounded-sm transition-all ${
                    isSelected ? "bg-amber-100 ring-2 ring-amber-500/80 font-black z-30" : "hover:bg-amber-50/50"
                  } ${
                    star === "Phúc" 
                      ? "text-[11px] sm:text-[12.5px] md:text-[14.5px] font-black text-red-600" 
                      : "text-[9.5px] sm:text-[11px] md:text-[12.5px]" + (["Tài", "Quan", "Quý", "Trang", "Hưng", "Tâm", "Điền", "Phú", "Thân", "Hoan", "Vượng"].includes(star) ? " font-black text-red-600" : " font-bold text-slate-900")
                  }`}>
                    {star.split(' ').map((word, wIdx) => (
                      <span key={wIdx} className="block">{word}</span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}

          {/* 24 Mountains */}
          {MOUNTAINS_24.map((mountain, i) => {
            const angle = (i * 360) / 24;
            const isPd = activeCompassIndex === 1;
            
            const isPointer = i === getPointerMountainIndex();
            const isManualSitting = (activeCompassIndex === 1) && mountain.name === selectedSittingMountain;
            
            const isSelected = selectedStarIndex !== null
              ? getAlignedMountainIndexForStar(selectedStarIndex) === i
              : isPointer;
            const isClickedPurple = !isPTNha && activeCompassIndex !== 2 && clickedMountainIdx === i;

            let textColor = mountain.color === 'red' ? (isPd ? 'text-red-700' : 'text-red-600') : (isPd ? 'text-slate-800' : 'text-slate-800');
            let bgColor = mountain.color === 'red' ? 'bg-red-600' : 'bg-slate-800';
            
            if (isClickedPurple) {
              textColor = 'text-purple-700';
              bgColor = 'bg-purple-600';
            } else if (isManualSitting) {
              textColor = "text-amber-900";
            } else if (['Càn', 'Hợi', 'Nhâm', 'Tý', 'Quý', 'Sửu'].includes(mountain.name)) {
              textColor = isPd ? 'text-blue-800' : 'text-blue-600';
              bgColor = 'bg-blue-600';
            } else if (['Cấn', 'Dần', 'Giáp', 'Mão', 'Ất', 'Thìn'].includes(mountain.name)) {
              textColor = isPd ? 'text-green-800' : 'text-green-600';
              bgColor = 'bg-green-600';
            } else if (['Tốn', 'Tỵ', 'Tị', 'Bính', 'Ngọ', 'Đinh', 'Mùi'].includes(mountain.name)) {
              textColor = isPd ? 'text-red-700' : 'text-red-600';
              bgColor = 'bg-red-600';
            } else if (['Khôn', 'Thân', 'Canh', 'Dậu', 'Tân', 'Tuất'].includes(mountain.name)) {
              textColor = isPd ? 'text-slate-700' : 'text-slate-500';
              bgColor = 'bg-slate-500';
            }
            
            const isPDMode = false;
            const isPD2Mode = activeCompassIndex === 1;
            const topPercent = isPD2Mode ? (hideOuterRing ? 14 : 16.6) : (hideOuterRing ? 7 : 14.5);
            const heightPercent = 50 - topPercent;
            const sepHeight = isPD2Mode ? (hideOuterRing ? '40%' : '42%') : (hideOuterRing ? '42%' : '44%');

            return (
              <div
                key={mountain.name}
                className={`absolute left-1/2 w-0 origin-bottom ${isPD2Mode ? 'z-50' : 'z-30'}`}
                style={{ top: `${topPercent}%`, height: `${heightPercent}%`, transform: `rotate(${angle}deg)` }}
              >
                {/* Separator lines for 24 mountains */}
                <div className="absolute left-0 top-0 w-[1px] h-full origin-bottom" style={{ transform: `rotate(7.5deg)` }}>
                  <div className="w-full bg-amber-400/60" style={{ height: sepHeight }}></div>
                </div>
                
                <div 
                  className={`absolute left-1/2 -translate-x-1/2 top-0 flex flex-col items-center justify-start pt-[1px] md:pt-[2px] ${isPD2Mode ? 'h-[48%]' : 'h-full'} w-[36px] cursor-pointer rounded transition-all hover:bg-amber-50/20 pointer-events-auto`}
                  onClick={(e) => handleMountainClick(e, i)}
                  onTouchEnd={(e) => {
                    if (e.touches && e.touches.length > 0) return;
                    if (!hasDraggedRef.current && activeCompassIndex !== 2) {
                      handleMountainClick(e, i);
                    }
                  }}
                >
                  {/* Incorrect Number Badge on Outer Ring */}
                  {activeCompassIndex === 2 && (
                    <div 
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingMountainIdx(i);
                      }}
                      className={`absolute -top-7 left-1/2 -translate-x-1/2 min-w-[20px] h-5 px-1 rounded-full border flex items-center justify-center text-[10px] font-black tracking-tighter transition-all cursor-pointer pointer-events-auto z-50 ${
                        incorrectNumbers[i] 
                          ? "bg-red-600 border-red-700 text-white scale-115 shadow-md shadow-red-500/30 ring-1 ring-red-300 animate-in zoom-in-50 duration-200" 
                          : "bg-white/95 border-red-300 text-red-600 hover:bg-red-50 hover:scale-110"
                      }`}
                      title={`Nhập số cho Sơn ${mountain.name}`}
                    >
                      {incorrectNumbers[i] || "+"}
                    </div>
                  )}

                  <div className={`${(isPDMode || isPD2Mode) ? 'text-[11px] sm:text-[13px] md:text-[15px] font-black' : 'text-[13px] sm:text-[17px] md:text-[21px] font-black'} tracking-tighter ${textColor} mb-1 px-1 py-0 leading-tight rounded-sm transition-all ${
                    activeCompassIndex === 2 
                      ? "pointer-events-auto cursor-pointer hover:bg-red-50/80 hover:text-red-700 active:scale-95 border border-dashed border-red-300/60" 
                      : ""
                  } ${
                    isManualSitting ? `bg-amber-100 ring-2 ring-[#5d3a1a] rounded-sm font-black z-50 ${isClickedPurple ? '' : 'text-amber-950'} shadow-sm` :
                    isSelected ? "bg-amber-100/90 border border-amber-500/80 rounded-sm shadow-xs font-black z-40" : ""
                  }`}>
                    {mountain.name}
                  </div>
                  
                  {/* Trigram drawing */}
                  <div className="flex flex-col gap-[1.5px] sm:gap-[2px] md:gap-[2.5px] mb-[1px] opacity-90 pt-0.5 pb-0.5">
                    {mountain.tri.split('').map((line, lineIdx) => (
                      <div key={lineIdx} className={`flex gap-[2px] ${isPD2Mode ? 'w-[16px] sm:w-[19px] md:w-[22px]' : 'w-[18px] sm:w-[22px] md:w-[26px]'}`}>
                        {line === '1' ? (
                          <div className={`${isPD2Mode ? 'h-[2.5px] sm:h-[3px] md:h-[3.5px]' : 'h-[3px] sm:h-[4px] md:h-[5px]'} w-full ${bgColor}`}></div>
                        ) : (
                          <>
                            <div className={`${isPD2Mode ? 'h-[2.5px] sm:h-[3px] md:h-[3.5px]' : 'h-[3px] sm:h-[4px] md:h-[5px]'} w-[45%] ${bgColor}`}></div>
                            <div className={`${isPD2Mode ? 'h-[2.5px] sm:h-[3px] md:h-[3.5px]' : 'h-[3px] sm:h-[4px] md:h-[5px]'} w-[45%] ${bgColor} ml-auto`}></div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Display circle for Bat San (Calculated) */}
                  <div className="-mt-0.5 flex items-center justify-center">
                    <div
                      className={`w-4.5 h-4.5 sm:w-5 sm:h-5 rounded-sm border border-amber-500 flex items-center justify-center font-bold shadow-sm text-[8px] sm:text-[9px] ${
                        ['SK', 'TY', 'PĐ', 'PV'].includes(mountainExtras[i])
                          ? "bg-red-500 text-white"
                          : "bg-white/90 text-amber-900"
                      }`}
                    >
                        {mountainExtras[i]}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* 8 Directions Ring */}
          {DIRECTIONS.map((dir, i) => {
            const angle = (i * 360) / 8;
            const isPDMode = false;
            const isPD2Mode = activeCompassIndex === 1;
            const topPercent = isPD2Mode ? (hideOuterRing ? 27 : 29.2) : (hideOuterRing ? 26 : 31.8);
            const heightPercent = 50 - topPercent;
            const sepHeight = isPD2Mode ? '68%' : (hideOuterRing ? '60%' : '65%');
            
            return (
              <div
                key={dir.name}
                className="absolute left-1/2 w-0 origin-bottom text-amber-900"
                style={{ 
                  top: `${topPercent}%`, 
                  height: `${heightPercent}%`, 
                  transform: `rotate(${angle}deg)`
                }}
              >
                {/* Direction separators */}
                <div className="absolute left-0 top-0 w-[1px] h-full origin-bottom" style={{ transform: `rotate(22.5deg)` }}>
                  <div className="w-full bg-amber-500/40" style={{ height: sepHeight }}></div>
                </div>

                <div className={`absolute left-1/2 -translate-x-1/2 ${isPDMode || isPD2Mode ? 'top-[4%]' : 'top-[15%]'} flex flex-col items-center justify-center`}>
                  {/* Direction Name */}
                  <span className={`font-black text-amber-950 uppercase tracking-tight ${isPDMode || isPD2Mode ? 'text-[9.5px] sm:text-[11.5px] md:text-[13.5px] mb-0.5' : 'text-[10px] sm:text-[12.5px] md:text-[14.5px] mb-0.5'}`}>
                    {dir.name}
                  </span>

                  {/* Bat San Label for 8 directions */}
                  {hexagram && (
                    <div className="mb-0">
                      <div className={`px-1.5 py-0.5 rounded-sm border border-amber-500/30 flex items-center justify-center font-bold shadow-sm text-[8px] sm:text-[9px] ${
                        ['SK', 'TY', 'PĐ', 'PV'].includes(getBatSanUser(symbolToBit[hexagram] || "", dir.tri.split('').reverse().join('')))
                          ? "bg-red-500 text-white border-red-400"
                          : "bg-white/90 text-amber-900"
                      }`}>
                        {getBatSanUser(symbolToBit[hexagram] || "", dir.tri.split('').reverse().join(''))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Pointer (fixed) - beautifully scaled and wrapped to sit perfectly aligned above the compass outer ring */}
        <div className="absolute inset-[8px] sm:inset-0 rounded-full border-2 border-transparent pointer-events-none z-10">
          <svg className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox={hideOuterRing ? "-200 -200 400 400" : "-240 -240 480 480"}>
            <polygon 
              points={hideOuterRing ? "0,-199 -7,-214 7,-214" : "0,-239 -8,-255 8,-255"} 
              fill="red" 
              className="drop-shadow-md"
            />
          </svg>
        </div>
                </div>
              </TransformComponent>
            </>
          )}
        </TransformWrapper>
      </div>
      </>
      )}

      {activeCompassIndex !== 2 && (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {/* Nút nhập độ số */}
            <div className="flex items-center gap-2 px-3 py-2 bg-white border border-amber-200 rounded-lg shadow-sm">
              <span className="text-sm font-bold text-amber-800">Độ số:</span>
              {(() => {
                 const r = rotation;
                 return (
                   <input 
                     type="number"
                     min="0"
                     max="360"
                     value={Math.round((-r % 360 + 360) % 360)}
                     onChange={(e) => {
                       const val = parseInt(e.target.value) || 0;
                       changeRotation(-val);
                     }}
                     className="w-16 text-center outline-none bg-transparent font-bold text-slate-700"
                     disabled={isLocked}
                   />
                 );
              })()}
            </div>
            
            {/* Hiện ra sơn */}
            <div className="px-4 py-2 bg-amber-100 border border-amber-300 rounded-lg shadow-sm text-sm font-bold text-amber-900 min-w-[100px] text-center">
              Sơn: {getCurrentMountain()}
            </div>

            {/* Khôi phục */}
            <button 
              onClick={() => {
                changeRotation(-180);
                changePhucDucRotation(0);
                changePhucDucRotation2(0);
                setHasManuallyRotatedPhucDuc(false);
                setHasManuallyRotatedPhucDuc2(false);
                setClickedMountainIdx(null);
                setGridNumberLeftData(Array(3).fill(null).map(() => Array(3).fill("")));
                setGridExtraData(Array(3).fill(null).map(() => Array(3).fill(null).map(() => Array(4).fill(""))));
              }}
              disabled={isLocked}
              className="px-4 py-2 bg-amber-800 rounded-lg shadow-sm text-sm font-bold text-white hover:bg-amber-900 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Khôi phục
            </button>

            {/* Khóa/Mở khóa */}
            <button 
              onClick={() => setIsLocked(!isLocked)}
              className={`flex items-center gap-2 px-4 py-2 border rounded-lg shadow-sm text-sm font-bold transition-colors ${
                isLocked 
                  ? "bg-red-50 border-red-200 text-red-700 hover:bg-red-100" 
                  : "bg-white border-amber-200 text-amber-800 hover:bg-amber-50"
              }`}
            >
              {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
              {isLocked ? "Đã khóa" : "Mở khóa"}
            </button>

          </div>
          <div className="mt-2 text-xs text-slate-500 font-medium">Góc hiện tại: {(() => {
            const r = rotation;
            return ((-r % 360 + 360) % 360 | 0);
          })()}° (Vuốt hoặc kéo để xoay)</div>
        </>
      )}

      {/* Detailed Interpretation Panel for Phuc Duc / 24 Mountains */}
      {activeCompassIndex === 1 && (
        <div className="mt-8 w-full max-w-[800px] bg-amber-50/60 border-2 border-amber-200 rounded-2xl p-4 sm:p-6 shadow-md text-amber-950 font-sans">
          {(() => {
            const activeStarIdx = selectedStarIndex !== null ? selectedStarIndex : getPointerStarIndex();
            const activeMountainIdx = getAlignedMountainIndexForStar(activeStarIdx);
            
            const starData = PHUC_DUC_INTERPRETATIONS[activeStarIdx];
            const mountainData = MOUNTAINS_24[activeMountainIdx];
            const batSanKey = mountainExtras[activeMountainIdx] || "";
            
            const interpretationText = getPhucDucInterpretation(activeStarIdx, batSanKey);
            const isGoodBatSan = ["SK", "TY", "PĐ", "PV"].includes(batSanKey);
            const batSanName = BAT_TRACH_MAP[batSanKey]?.fullName || batSanKey;

            return (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-amber-200 pb-3 gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                      {starData?.shortName}
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-black text-amber-900 tracking-wide uppercase">
                        Sao {starData?.name || "Chưa chọn"}
                      </h3>
                      <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                        Cung giải nghĩa thuộc Vòng Phúc Đức
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="px-3 py-1.5 bg-amber-100 rounded-lg border border-amber-300 shadow-sm text-xs font-black text-amber-900">
                      Sơn {mountainData?.name || "Chưa chọn"} (Độ: {activeMountainIdx * 15}°)
                    </div>
                    {batSanKey && (
                      <div className={`px-3 py-1.5 rounded-lg text-xs font-black text-white shadow-sm ${
                        isGoodBatSan ? "bg-emerald-600" : "bg-rose-600"
                      }`}>
                        Bát San: {batSanName} ({batSanKey})
                      </div>
                    )}
                  </div>
                </div>

                {starData?.description && (
                  <div className="bg-white/80 border border-amber-100 rounded-xl p-3.5 shadow-sm text-sm italic text-amber-950">
                    <strong className="not-italic text-amber-900 font-bold block mb-1">Mô tả tính chất sao:</strong>
                    {beautifyPhucDucText(starData.description)}
                  </div>
                )}

                <div className="bg-white border text-slate-800 border-red-100 rounded-2xl p-5 shadow-sm">
                  <h4 className="text-sm font-black text-red-800 uppercase tracking-widest mb-2 flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-600"></span>
                    Luận giải chi tiết {starData?.name && `sao ${starData.name}`} phối cung {batSanName || "Bát Trạch"}
                  </h4>
                  <p className="text-sm sm:text-base leading-relaxed text-slate-800 font-medium whitespace-pre-line first-letter:text-2xl first-letter:font-black first-letter:text-red-700">
                    {interpretationText}
                  </p>
                </div>
              </div>
            );
          })()}
        </div>
      )}
      
      {!showOnlyCompass && (
        <>
          {/* 9-Palace Grid Title */}
          <div id="bang-cuu-cung" className="mt-8 mb-2 flex flex-col items-center justify-center text-center px-4">
            <div className="flex items-center gap-2 px-3.5 py-1 bg-amber-100 border border-amber-300 rounded-full text-amber-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-2xs">
              <span>▦ Bảng Cửu Cung Phong Thủy</span>
            </div>
            <p className="text-xs text-amber-800/80 font-bold mt-1">
              Đồng bộ theo Hướng {getCurrentMountain()} ({Math.round((-rotation % 360 + 360) % 360)}°) — Tọa {selectedSittingMountain || getMountainNameAtPointer(rotation + 180)} ({Math.round((-(rotation + 180) % 360 + 360) % 360)}°)
            </p>
          </div>

          {/* Grid Controls */}
          <div className="mt-2 flex flex-row items-center justify-center gap-2">
            <button
              onClick={() => setActiveGridMode("2col")}
              className={`px-4 py-2 font-bold text-sm tracking-wide rounded-full transition-all border ${activeGridMode === "2col" ? "bg-amber-100 text-amber-800 border-amber-300 shadow-sm" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
            >
              Bảng 2 cột
            </button>
            <button
              onClick={() => setActiveGridMode("4col")}
              className={`px-4 py-2 font-bold text-sm tracking-wide rounded-full transition-all border ${activeGridMode === "4col" ? "bg-amber-100 text-amber-800 border-amber-300 shadow-sm" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
            >
              Bảng 4 cột
            </button>
          </div>

          {/* 9-Palace Grids */}
          <div className="mt-4 w-full max-w-[800px] mx-auto shrink-0 mb-8 flex flex-col justify-center items-center px-4">
            {/* Grid 1: 4 columns */}
            {activeGridMode === "4col" && (
            <>
            <div className="w-full flex flex-col items-center">
            <div className="w-full text-center text-sm sm:text-base font-black text-amber-900 uppercase mb-2 tracking-widest flex items-center justify-center gap-2">
              <span>Hướng: {getCurrentMountain()} ({Math.round((-rotation % 360 + 360) % 360)}°)</span>
            </div>
        <div className="flex justify-end items-center w-full px-2 mb-2">
          <button
            onClick={() => setShowRightTrigrams(!showRightTrigrams)}
            className="text-xs px-3 py-1.5 md:px-4 md:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-300 font-bold transition-all active:scale-95 active:translate-y-px shadow-sm"
          >
            {showRightTrigrams
              ? "Hiển thị số (cột 4 ô)"
              : "Hiển thị quẻ (cột 4 ô)"}
          </button>
        </div>
        <div className="grid grid-cols-3 aspect-[108/130] w-full max-w-[430px] sm:max-w-[480px] md:max-w-[540px] lg:max-w-[600px] border-2 border-slate-400 rounded-xl md:rounded-3xl shadow-sm bg-white">
          {[0, 1, 2].map((rowIndex) => (
            <React.Fragment key={rowIndex}>
              {[0, 1, 2].map((colIndex) => (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className={`border-slate-400 flex items-center justify-center relative
                    ${rowIndex !== 2 ? "border-b-2" : ""} 
                    ${colIndex !== 2 ? "border-r-2" : ""}`}
                >
                  {/* Left Number Selection Cell (1-9) */}
                  <div className="w-[40%] h-full flex flex-col justify-center border-r border-slate-200">
                    <div className="h-full w-full relative">
                      <CustomNumberSelect
                        value={gridNumberLeftData[rowIndex][colIndex]}
                        displayValue={getPalaceNameForNumber(gridNumberLeftData[rowIndex][colIndex], rowIndex, colIndex)}
                        textColorClass={
                          !(rowIndex === 1 && colIndex === 1) && gridNumberLeftData[rowIndex][colIndex] === "5"
                            ? "text-red-600"
                            : "text-slate-800"
                        }
                        onChange={(v) => {
                          const newData = [
                            ...gridNumberLeftData.map((row) => [...row]),
                          ];
                          newData[rowIndex][colIndex] = v;

                          if (
                            rowIndex === 1 &&
                            colIndex === 1 &&
                            (!v || v === "")
                          ) {
                            setGridNumberLeftData(
                              Array(3).fill(null).map(() => Array(3).fill("")),
                            );
                            return;
                          }

                          let filledCellsCount = 0;
                          for (let r = 0; r < 3; r++) {
                            for (let c = 0; c < 3; c++) {
                              if (newData[r][c] && newData[r][c] !== "")
                                filledCellsCount++;
                            }
                          }

                          if (filledCellsCount === 3) {
                            const rotatePath = (p: number[][]) =>
                              p.map(([r, c]) => [c, 2 - r]);
                            let f: number[][] = [
                              [1, 1], [2, 2], [1, 2], [2, 0], [0, 1], [2, 1], [0, 2], [1, 0], [0, 0],
                            ];
                            let b: number[][] = [
                              [1, 1], [2, 2], [2, 1], [0, 2], [1, 0], [1, 2], [2, 0], [0, 1], [0, 0],
                            ];
                            const paths: number[][][] = [];
                            for (let i = 0; i < 4; i++) {
                              paths.push(f);
                              f = rotatePath(f);
                            }
                            for (let i = 0; i < 4; i++) {
                              paths.push(b);
                              b = rotatePath(b);
                            }
                            for (const path of paths) {
                              const [r0, c0] = path[0];
                              const [r1, c1] = path[1];
                              const [r2, c2] = path[2];
                              if (
                                newData[r0][c0] &&
                                newData[r1][c1] &&
                                newData[r2][c2]
                              ) {
                                const v0 = parseInt(newData[r0][c0], 10);
                                const v1 = parseInt(newData[r1][c1], 10);
                                const v2 = parseInt(newData[r2][c2], 10);
                                if (!isNaN(v0) && !isNaN(v1) && !isNaN(v2)) {
                                  const diff1 = (v1 - v0 + 9) % 9;
                                  const diff2 = (v2 - v1 + 9) % 9;
                                  if (
                                    diff1 === diff2 &&
                                    (diff1 === 1 || diff1 === 8)
                                  ) {
                                    const step = diff1 === 1 ? 1 : -1;
                                    let currentVal = v0;
                                    for (let i = 0; i < path.length; i++) {
                                      const [r, c] = path[i];
                                      newData[r][c] = currentVal.toString();
                                      currentVal += step;
                                      if (currentVal > 9) currentVal = 1;
                                      if (currentVal < 1) currentVal = 9;
                                    }
                                    break;
                                  }
                                }
                              }
                            }
                          }

                          setGridNumberLeftData(newData);
                        }}
                        className="text-3xl md:text-4xl lg:text-5xl font-black text-slate-800"
                      />
                      {(() => {
                        const isCenter = rowIndex === 1 && colIndex === 1;
                        const doorName = getDoorName(gridNumberLeftData[rowIndex][colIndex], gridNumberLeftData[1][1], isCenter);
                        if (!doorName) return null;
                        const attrs = DOOR_ATTRIBUTES[doorName] || { color: "text-red-600", subtitle: "" };
                        return (
                          <div className="absolute pointer-events-none pb-0.5 sm:pb-1 bottom-0 w-full flex flex-col items-center justify-end">
                            <span className={`text-[11px] md:text-[12px] font-bold line-clamp-1 opacity-90 leading-none ${attrs.color}`}>{doorName}</span>
                            {attrs.subtitle && <span className={`text-[9px] md:text-[10px] font-bold line-clamp-1 opacity-80 leading-none mt-[1px] md:mt-0.5 ${attrs.color}`}>{attrs.subtitle}</span>}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Main large input area */}
                  <div className="w-[28%] h-full flex flex-col border-r border-slate-200">
                    {[0, 1, 2, 3].map((midIdx) => {
                      const c0 = getCorrespondingCenterNumber(0, gridNumberLeftData, gridExtraData);
                      const c1 = getCorrespondingCenterNumber(1, gridNumberLeftData, gridExtraData);
                      const c2 = getCorrespondingCenterNumber(2, gridNumberLeftData, gridExtraData);
                      const c3 = getCorrespondingCenterNumber(3, gridNumberLeftData, gridExtraData);
                      let calculatedValue = "";
                      if (midIdx === 0) {
                        calculatedValue = getRootPalaceTrigram(
                          resolveTrigramValue(gridExtraData[rowIndex][colIndex][0], c0),
                          resolveTrigramValue(gridExtraData[rowIndex][colIndex][1], c1),
                        );
                      } else if (midIdx === 1) {
                        calculatedValue = getBatSanTrigram(
                          resolveTrigramValue(gridExtraData[rowIndex][colIndex][0], c0),
                          resolveTrigramValue(gridExtraData[rowIndex][colIndex][1], c1),
                        );
                      } else if (midIdx === 2) {
                        calculatedValue = getRootPalaceTrigram(
                          resolveTrigramValue(gridExtraData[rowIndex][colIndex][2], c2),
                          resolveTrigramValue(gridExtraData[rowIndex][colIndex][3], c3),
                        );
                      } else if (midIdx === 3) {
                        calculatedValue = getBatSanTrigram(
                          resolveTrigramValue(gridExtraData[rowIndex][colIndex][2], c2),
                          resolveTrigramValue(gridExtraData[rowIndex][colIndex][3], c3),
                        );
                      }
                      const displayString = getTrigramDisplay(calculatedValue);

                      return (
                        <div
                          key={midIdx}
                          className={`h-1/4 w-full relative flex items-center justify-center bg-slate-50 ${midIdx !== 3 ? "border-b border-slate-200" : ""}`}
                        >
                          <span
                            className={`text-slate-800 ${displayString && calculatedValue !== "5" ? "text-2xl md:text-[2rem] lg:text-[2.5rem] font-bold leading-none" : "text-lg md:text-2xl lg:text-3xl font-black"} transition-colors`}
                          >
                            {displayString}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Column of 4 small cells on the right */}
                  <div className="w-[32%] h-full flex flex-col">
                    {[0, 1, 2, 3].map((sideIdx) => {
                      const sideCenterNum = getCorrespondingCenterNumber(sideIdx, gridNumberLeftData, gridExtraData);
                      return (
                      <div
                        key={sideIdx}
                        className={`w-full h-1/4 relative ${sideIdx !== 3 ? "border-b border-slate-300" : ""}`}
                      >
                        <CustomNumberSelect
                          value={gridExtraData[rowIndex][colIndex][sideIdx]}
                          displayValue={
                            showRightTrigrams
                              ? getTrigramDisplay(gridExtraData[rowIndex][colIndex][sideIdx], sideCenterNum)
                              : gridExtraData[rowIndex][colIndex][sideIdx] === "5"
                                ? (rowIndex === 1 && colIndex === 1 ? "5" : resolveTrigramValue(gridExtraData[rowIndex][colIndex][sideIdx], sideCenterNum))
                                : undefined
                          }
                          className={`w-full h-full ${showRightTrigrams && gridExtraData[rowIndex][colIndex][sideIdx] !== "" && gridExtraData[rowIndex][colIndex][sideIdx] !== "5" ? "text-2xl md:text-[2.2rem] lg:text-[2.5rem] font-bold leading-none" : "text-lg md:text-2xl lg:text-3xl font-black"}`}
                          textColorClass={
                            gridExtraData[rowIndex][colIndex][sideIdx] === "5" &&
                            !(rowIndex === 1 && colIndex === 1) &&
                            resolveTrigramValue(gridExtraData[rowIndex][colIndex][sideIdx], sideCenterNum) !== "5"
                              ? "text-red-500"
                              : "text-slate-800"
                          }
                          onChange={(v) => {
                            const newData = [
                              ...gridExtraData.map((r) => r.map((c) => [...c])),
                            ];
                            newData[rowIndex][colIndex][sideIdx] = v;

                            if (
                              rowIndex === 1 &&
                              colIndex === 1 &&
                              (!v || v === "")
                            ) {
                              for (let r = 0; r < 3; r++) {
                                for (let c = 0; c < 3; c++) {
                                  newData[r][c][sideIdx] = "";
                                }
                              }
                              setGridExtraData(newData);
                              return;
                            }

                            let filledCellsCount = 0;
                            for (let r = 0; r < 3; r++) {
                              for (let c = 0; c < 3; c++) {
                                if (
                                  newData[r][c][sideIdx] &&
                                  newData[r][c][sideIdx] !== ""
                                )
                                  filledCellsCount++;
                              }
                            }

                            if (filledCellsCount === 3) {
                              const rotatePath = (p: number[][]) =>
                                p.map(([r, c]) => [c, 2 - r]);
                              let f: number[][] = [
                                [1, 1], [2, 2], [1, 2], [2, 0], [0, 1], [2, 1], [0, 2], [1, 0], [0, 0],
                              ];
                              let b: number[][] = [
                                [1, 1], [2, 2], [2, 1], [0, 2], [1, 0], [1, 2], [2, 0], [0, 1], [0, 0],
                              ];
                              const paths: number[][][] = [];
                              for (let i = 0; i < 4; i++) {
                                paths.push(f);
                                f = rotatePath(f);
                              }
                              for (let i = 0; i < 4; i++) {
                                paths.push(b);
                                b = rotatePath(b);
                              }
                              for (const path of paths) {
                                const [r0, c0] = path[0];
                                const [r1, c1] = path[1];
                                const [r2, c2] = path[2];
                                if (
                                  newData[r0][c0][sideIdx] &&
                                  newData[r1][c1][sideIdx] &&
                                  newData[r2][c2][sideIdx]
                                ) {
                                  const v0 = parseInt(
                                    newData[r0][c0][sideIdx],
                                    10,
                                  );
                                  const v1 = parseInt(
                                    newData[r1][c1][sideIdx],
                                    10,
                                  );
                                  const v2 = parseInt(
                                    newData[r2][c2][sideIdx],
                                    10,
                                  );
                                  if (!isNaN(v0) && !isNaN(v1) && !isNaN(v2)) {
                                    const diff1 = (v1 - v0 + 9) % 9;
                                    const diff2 = (v2 - v1 + 9) % 9;
                                    if (
                                      diff1 === diff2 &&
                                      (diff1 === 1 || diff1 === 8)
                                    ) {
                                      const step = diff1 === 1 ? 1 : -1;
                                      let currentVal = v0;
                                      for (let i = 0; i < path.length; i++) {
                                        const [r, c] = path[i];
                                        newData[r][c][sideIdx] =
                                          currentVal.toString();
                                        currentVal += step;
                                        if (currentVal > 9) currentVal = 1;
                                        if (currentVal < 1) currentVal = 9;
                                      }
                                      break;
                                    }
                                  }
                                }
                              }
                            }
                            setGridExtraData(newData);
                          }}
                        />
                      </div>
                    );
                  })}
                  </div>
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
        </div>

        
        </>
        )}
        {/* Grid 2: 2 columns */}
        {activeGridMode === "2col" && (
        <>
        <div className="w-full flex flex-col items-center">
          <div className="w-full text-center text-sm sm:text-base font-black text-amber-900 uppercase mb-2 tracking-widest flex items-center justify-center gap-2">
            <span>Hướng: {getCurrentMountain()} ({Math.round((-rotation % 360 + 360) % 360)}°)</span>
          </div>
<div className="flex justify-end items-center w-full px-2 mb-2">
            <button
              onClick={() => setShowRightTrigrams(!showRightTrigrams)}
              className="text-xs px-3 py-1.5 md:px-4 md:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-300 font-bold transition-all active:scale-95 active:translate-y-px shadow-sm"
            >
              {showRightTrigrams
                ? "Hiển thị số (cột 2 ô)"
                : "Hiển thị quẻ (cột 2 ô)"}
            </button>
          </div>
          <div className="grid grid-cols-3 aspect-[108/80] w-full max-w-[430px] sm:max-w-[540px] md:max-w-[650px] lg:max-w-[750px] border-2 border-slate-400 rounded-xl md:rounded-3xl shadow-sm bg-white">
            {[0, 1, 2].map((rowIndex) => (
              <React.Fragment key={rowIndex}>
                {[0, 1, 2].map((colIndex) => (
                  <div
                    key={`${rowIndex}-${colIndex}`}
                    className={`border-slate-400 flex items-center justify-center relative
                      ${rowIndex !== 2 ? "border-b-2" : ""} 
                      ${colIndex !== 2 ? "border-r-2" : ""}`}
                  >
                    {/* Left Number Selection Cell (1-9) */}
                    <div className="w-[40%] h-full flex flex-col justify-center border-r border-slate-200">
                      <div className="h-full w-full relative">
                        <CustomNumberSelect
                          value={gridNumberLeftData[rowIndex][colIndex]}
                          displayValue={
                            !(rowIndex === 1 && colIndex === 1) && gridNumberLeftData[rowIndex][colIndex] === "5"
                              ? `5 (${["1", "3", "6", "8"].includes(gridNumberLeftData[1][1]) ? "8" : ["2", "4", "5", "7", "9"].includes(gridNumberLeftData[1][1]) ? "2" : "8"})`
                              : undefined
                          }
                          textColorClass={
                            !(rowIndex === 1 && colIndex === 1) && gridNumberLeftData[rowIndex][colIndex] === "5"
                              ? "text-red-600"
                              : "text-slate-800"
                          }
                          onChange={(v) => {
                            const newData = [
                              ...gridNumberLeftData.map((row) => [...row]),
                            ];
                            newData[rowIndex][colIndex] = v;

                            if (
                              rowIndex === 1 &&
                              colIndex === 1 &&
                              (!v || v === "")
                            ) {
                              setGridNumberLeftData(
                                Array(3).fill(null).map(() => Array(3).fill("")),
                              );
                              return;
                            }

                            if (isPTNha && rowIndex === 1 && colIndex === 1 && v) {
                              const cNum = parseInt(v, 10);
                              if (!isNaN(cNum)) {
                                const m = getCurrentMountain();
                                const isPos = isPositiveFlightPTNha(m, cNum, cNum);
                                const PALACE_SEQ = [[2, 2], [1, 2], [2, 0], [0, 1], [2, 1], [0, 2], [1, 0], [0, 0]];
                                for (let i = 1; i <= 8; i++) {
                                  const [pr, pc] = PALACE_SEQ[i - 1];
                                  newData[pr][pc] = (isPos ? (cNum + i - 1) % 9 + 1 : (cNum - i + 9 - 1) % 9 + 1).toString();
                                }
                                setGridNumberLeftData(newData);
                                return;
                              }
                            }

                            let filledCellsCount = 0;
                            for (let r = 0; r < 3; r++) {
                              for (let c = 0; c < 3; c++) {
                                if (newData[r][c] && newData[r][c] !== "")
                                  filledCellsCount++;
                              }
                            }

                            if (filledCellsCount === 3) {
                              const rotatePath = (p: number[][]) =>
                                p.map(([r, c]) => [c, 2 - r]);
                              let f: number[][] = [
                                [1, 1], [2, 2], [1, 2], [2, 0], [0, 1], [2, 1], [0, 2], [1, 0], [0, 0],
                              ];
                              let b: number[][] = [
                                [1, 1], [2, 2], [2, 1], [0, 2], [1, 0], [1, 2], [2, 0], [0, 1], [0, 0],
                              ];
                              const paths: number[][][] = [];
                              for (let i = 0; i < 4; i++) {
                                paths.push(f);
                                f = rotatePath(f);
                              }
                              for (let i = 0; i < 4; i++) {
                                paths.push(b);
                                b = rotatePath(b);
                              }
                              for (const path of paths) {
                                const [r0, c0] = path[0];
                                const [r1, c1] = path[1];
                                const [r2, c2] = path[2];
                                if (
                                  newData[r0][c0] &&
                                  newData[r1][c1] &&
                                  newData[r2][c2]
                                ) {
                                  const v0 = parseInt(
                                    newData[r0][c0],
                                    10,
                                  );
                                  const v1 = parseInt(
                                    newData[r1][c1],
                                    10,
                                  );
                                  const v2 = parseInt(
                                    newData[r2][c2],
                                    10,
                                  );
                                  if (!isNaN(v0) && !isNaN(v1) && !isNaN(v2)) {
                                    const diff1 = (v1 - v0 + 9) % 9;
                                    const diff2 = (v2 - v1 + 9) % 9;
                                    if (
                                      diff1 === diff2 &&
                                      (diff1 === 1 || diff1 === 8)
                                    ) {
                                      const step = diff1 === 1 ? 1 : -1;
                                      let currentVal = v0;
                                      for (let i = 0; i < path.length; i++) {
                                        const [r, c] = path[i];
                                        newData[r][c] =
                                          currentVal.toString();
                                        currentVal += step;
                                        if (currentVal > 9) currentVal = 1;
                                        if (currentVal < 1) currentVal = 9;
                                      }
                                      break;
                                    }
                                  }
                                }
                              }
                            }
                            setGridNumberLeftData(newData);
                          }}
                        />
                        {(() => {
                          const isCenter = rowIndex === 1 && colIndex === 1;
                          const doorName = getDoorName(gridNumberLeftData[rowIndex][colIndex], gridNumberLeftData[1][1], isCenter);
                          if (!doorName) return null;
                          const attrs = DOOR_ATTRIBUTES[doorName] || { color: "text-red-600", subtitle: "" };
                          return (
                            <div className="absolute pointer-events-none pb-0.5 sm:pb-1 bottom-0 w-full flex flex-col items-center justify-end">
                              <span className={`text-[11px] md:text-[12px] font-bold line-clamp-1 opacity-90 leading-none ${attrs.color}`}>{doorName}</span>
                              {attrs.subtitle && <span className={`text-[9px] md:text-[10px] font-bold line-clamp-1 opacity-80 leading-none mt-[1px] md:mt-0.5 ${attrs.color}`}>{attrs.subtitle}</span>}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Main large input area */}
                    <div className="w-[28%] h-full flex flex-col border-r border-slate-200">
                      {[0, 1].map((midIdx) => {
                        const center0 = getCorrespondingCenterNumber(0, gridNumberLeftData, gridExtraData);
                        const center1 = getCorrespondingCenterNumber(1, gridNumberLeftData, gridExtraData);
                        let calculatedValue = "";
                        if (midIdx === 0) {
                          calculatedValue = getRootPalaceTrigram(
                            resolveTrigramValue(gridExtraData[rowIndex][colIndex][0], center0),
                            resolveTrigramValue(gridExtraData[rowIndex][colIndex][1], center1),
                          );
                        } else if (midIdx === 1) {
                          calculatedValue = getBatSanTrigram(
                            resolveTrigramValue(gridExtraData[rowIndex][colIndex][0], center0),
                            resolveTrigramValue(gridExtraData[rowIndex][colIndex][1], center1),
                          );
                        }
                        const displayString = getTrigramDisplay(calculatedValue);

                        return (
                          <div
                            key={midIdx}
                            className={`h-1/2 w-full relative flex items-center justify-center bg-slate-50 ${midIdx !== 1 ? "border-b border-slate-200" : ""}`}
                          >
                            <span
                              className={`text-slate-800 ${displayString && calculatedValue !== "5" ? "text-2xl md:text-[2rem] lg:text-[2.5rem] font-bold leading-none" : "text-lg md:text-2xl lg:text-3xl font-black"} transition-colors`}
                            >
                              {displayString}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Column of 2 small cells on the right */}
                    <div className="w-[32%] h-full flex flex-col">
                      {[0, 1].map((sideIdx) => {
                        const sideCenterNum = getCorrespondingCenterNumber(sideIdx, gridNumberLeftData, gridExtraData);
                        return (
                        <div
                          key={sideIdx}
                          className={`w-full h-1/2 relative ${sideIdx !== 1 ? "border-b border-slate-300" : ""}`}
                        >
                          <CustomNumberSelect
                            value={gridExtraData[rowIndex][colIndex][sideIdx]}
                            displayValue={
                              showRightTrigrams
                                ? getTrigramDisplay(gridExtraData[rowIndex][colIndex][sideIdx], sideCenterNum)
                                : gridExtraData[rowIndex][colIndex][sideIdx] === "5"
                                  ? (rowIndex === 1 && colIndex === 1 ? "5" : resolveTrigramValue(gridExtraData[rowIndex][colIndex][sideIdx], sideCenterNum))
                                  : undefined
                            }
                            className={`w-full h-full ${showRightTrigrams && gridExtraData[rowIndex][colIndex][sideIdx] !== "" && gridExtraData[rowIndex][colIndex][sideIdx] !== "5" ? "text-2xl md:text-[2.2rem] lg:text-[2.5rem] font-bold leading-none" : "text-lg md:text-2xl lg:text-3xl font-black"}`}
                            textColorClass={
                              gridExtraData[rowIndex][colIndex][sideIdx] === "5" &&
                              !(rowIndex === 1 && colIndex === 1) &&
                              resolveTrigramValue(gridExtraData[rowIndex][colIndex][sideIdx], sideCenterNum) !== "5"
                                ? "text-red-500"
                                : "text-slate-800"
                            }
                            onChange={(v) => {
                              const newData = [
                                ...gridExtraData.map((r) => r.map((c) => [...c])),
                              ];
                              newData[rowIndex][colIndex][sideIdx] = v;

                              if (
                                rowIndex === 1 &&
                                colIndex === 1 &&
                                (!v || v === "")
                              ) {
                                for (let r = 0; r < 3; r++) {
                                  for (let c = 0; c < 3; c++) {
                                    newData[r][c][sideIdx] = "";
                                  }
                                }
                                setGridExtraData(newData);
                                return;
                              }

                              if (isPTNha && rowIndex === 1 && colIndex === 1 && v) {
                                const enterNum = parseInt(v, 10);
                                if (!isNaN(enterNum)) {
                                  const rootC = parseInt(gridNumberLeftData[1][1], 10) || 5;
                                  const mName = sideIdx === 0 ? getCurrentMountain() : getSittingMountain();
                                  const isPos = isPositiveFlightPTNha(mName, enterNum, rootC);
                                  const PALACE_SEQ = [[2, 2], [1, 2], [2, 0], [0, 1], [2, 1], [0, 2], [1, 0], [0, 0]];
                                  for (let i = 1; i <= 8; i++) {
                                    const [pr, pc] = PALACE_SEQ[i - 1];
                                    newData[pr][pc][sideIdx] = (isPos ? (enterNum + i - 1) % 9 + 1 : (enterNum - i + 9 - 1) % 9 + 1).toString();
                                  }
                                  setGridExtraData(newData);
                                  return;
                                }
                              }

                              let filledCellsCount = 0;
                              for (let r = 0; r < 3; r++) {
                                for (let c = 0; c < 3; c++) {
                                  if (
                                    newData[r][c][sideIdx] &&
                                    newData[r][c][sideIdx] !== ""
                                  )
                                    filledCellsCount++;
                                }
                              }

                              if (filledCellsCount === 3) {
                                const rotatePath = (p: number[][]) =>
                                  p.map(([r, c]) => [c, 2 - r]);
                                let f: number[][] = [
                                  [1, 1], [2, 2], [1, 2], [2, 0], [0, 1], [2, 1], [0, 2], [1, 0], [0, 0],
                                ];
                                let b: number[][] = [
                                  [1, 1], [2, 2], [2, 1], [0, 2], [1, 0], [1, 2], [2, 0], [0, 1], [0, 0],
                                ];
                                const paths: number[][][] = [];
                                for (let i = 0; i < 4; i++) {
                                  paths.push(f);
                                  f = rotatePath(f);
                                }
                                for (let i = 0; i < 4; i++) {
                                  paths.push(b);
                                  b = rotatePath(b);
                                }
                                for (const path of paths) {
                                  const [r0, c0] = path[0];
                                  const [r1, c1] = path[1];
                                  const [r2, c2] = path[2];
                                  if (
                                    newData[r0][c0][sideIdx] &&
                                    newData[r1][c1][sideIdx] &&
                                    newData[r2][c2][sideIdx]
                                  ) {
                                    const v0 = parseInt(newData[r0][c0][sideIdx], 10);
                                    const v1 = parseInt(newData[r1][c1][sideIdx], 10);
                                    const v2 = parseInt(newData[r2][c2][sideIdx], 10);
                                    if (!isNaN(v0) && !isNaN(v1) && !isNaN(v2)) {
                                      const diff1 = (v1 - v0 + 9) % 9;
                                      const diff2 = (v2 - v1 + 9) % 9;
                                      if (
                                        diff1 === diff2 &&
                                        (diff1 === 1 || diff1 === 8)
                                      ) {
                                        const step = diff1 === 1 ? 1 : -1;
                                        let currentVal = v0;
                                        for (let i = 0; i < path.length; i++) {
                                          const [r, c] = path[i];
                                          newData[r][c][sideIdx] = currentVal.toString();
                                          currentVal += step;
                                          if (currentVal > 9) currentVal = 1;
                                          if (currentVal < 1) currentVal = 9;
                                        }
                                        break;
                                      }
                                    }
                                  }
                                }
                              }
                              setGridExtraData(newData);
                            }}
                          />
                        </div>
                      );
                    })}
                    </div>
                  </div>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Bảng Lập Quẻ 12 Hào Nhà Ở (riêng tab Phong Thủy Nhà) */}
        {isPTNha && (
          <div className="w-full flex justify-center mt-4">
            <Que12HaoPhongThuyNha
              facingM={getCurrentMountain()}
              sittingM={getSittingMountain()}
              rotation={rotation}
              mainGrid={gridNumberLeftData}
              extraGrid={gridExtraData}
            />
          </div>
        )}

                </>
        )}
          </div>
        </>
      )}

      {/* Incorrect Mountain Number Input Modal */}
      {editingMountainIdx !== null && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setEditingMountainIdx(null)}
        >
          <div 
            className="bg-[#FFFDF5] p-5 rounded-2xl shadow-2xl border border-red-100 max-w-[280px] w-full text-center flex flex-col gap-4 pointer-events-auto animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-red-600/70 uppercase tracking-widest">La Bàn Đánh Dấu Sai</span>
              <span className="text-lg font-black text-red-800 uppercase tracking-wider">
                Sơn {MOUNTAINS_24[editingMountainIdx].name} ({editingMountainIdx + 1})
              </span>
            </div>
            
            <input
              type="text"
              placeholder="Nhập số..."
              value={incorrectNumbers[editingMountainIdx] || ""}
              onChange={(e) => {
                const val = e.target.value;
                setIncorrectNumbers(prev => {
                  const copy = [...prev];
                  copy[editingMountainIdx] = val;
                  return copy;
                });
              }}
              className="w-full text-center py-2.5 px-3 border-2 border-red-200 rounded-xl font-black text-2xl text-red-900 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100 bg-red-50/20"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setEditingMountainIdx(null);
                }
              }}
            />
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setIncorrectNumbers(prev => {
                    const copy = [...prev];
                    copy[editingMountainIdx] = "";
                    return copy;
                  });
                  setEditingMountainIdx(null);
                }}
                className="flex-1 py-2 px-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-500 hover:bg-slate-50 transition-colors"
              >
                Xóa
              </button>
              <button
                onClick={() => setEditingMountainIdx(null)}
                className="flex-1 py-2 px-3 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-md shadow-red-900/20"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Compass24;
