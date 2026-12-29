import type { Concept } from "@/domain/buyer";
import { brief } from "@/domain/production";
import { conceptInfo } from "@/domain/platform";
const sets: Record<string, string[]> = {
  Jaket: [
    "M32 12L14 21 2 85 17 90 26 43V99H74V43L83 90 98 85 86 21 68 12 59 9Q50 20 41 9Z",
    "M26 33H74M50 15V99M30 42h15v13H30ZM55 42h15v13H55ZM26 92H74M32 12L42 28 50 15 58 28 68 12",
    "M26 31H74M26 92H74M50 31V92",
    "M33 11L29 40V99M67 11L71 40V99M50 15V99M29 32H71",
  ],
  Atasan: [
    "M37 10L20 16 3 42 21 52 27 42V96H73V42L79 52 97 42 80 16 63 10Q50 32 37 10Z",
    "M34 12Q50 40 66 12M27 90H73M9 37L24 46M76 46L91 37",
    "M32 12Q50 27 68 12M27 90H73",
    "M27 42L31 13M73 42L69 13M50 22V96",
  ],
  Tas: [
    "M14 40H86V96H14ZM32 40V24C32 0 68 0 68 24V40H62V24C62 10 38 10 38 24V40Z",
    "M14 48H86M34 55H66V76L50 83 34 76ZM14 88H86",
    "M14 48H86M14 88H86M32 40V60M68 40V60",
    "M14 84H86M14 48H86M32 40V84M68 40V84",
  ],
  Rok: [
    "M28 12H72L94 95Q50 102 6 95Z",
    "M26 22H74M39 22L27 97M61 22L73 97",
    "M26 22H74M50 22V99M35 22L41 36M65 22L59 36",
    "M26 22H74M39 22L27 97M61 22L73 97M50 22V99",
  ],
  Rompi: [
    "M35 8L21 14Q27 48 12 48L12 95 42 100 50 92 58 100 88 95V48Q73 48 79 14L65 8 50 39Z",
    "M50 39V92M35 8L31 28 50 53 69 28 65 8M19 72H41M59 72H81",
    "M12 50H88M50 39V92",
    "M34 8L28 50 32 98M66 8L72 50 68 98M50 39V92",
  ],
};
const panels: Record<string, string> = {
  Tas: "M5 28h40v45H5ZM55 28h40v45H55ZM5 79h90v9H5ZM5 12h90v4H5ZM5 19h90v4H5Z",
  Rok: "M3 15H97V23H3ZM13 29H26L36 91H3ZM44 29H56L65 91H35ZM74 29H87L97 91H64Z",
  Jaket:
    "M4 26Q13 23 15 17L24 21Q19 38 29 43V85H4ZM35 22L44 18Q50 25 56 18L65 22Q60 38 69 43V85H31V43Q40 38 35 22ZM76 37Q86 5 96 37L92 85H80ZM4 89H68V95H4Z",
  Atasan:
    "M6 19L15 15Q22 35 29 15L38 19Q34 37 43 42V80H2V42Q10 37 6 19ZM56 19L65 15Q72 23 79 15L88 19Q84 37 93 42V80H52V42Q60 37 56 19ZM18 99Q34 72 50 99Z",
  Rompi:
    "M3 40L14 14L25 16Q17 34 28 43V87L3 92ZM37 17L44 13Q50 22 56 13L63 17Q58 38 68 44V90H32V44Q42 38 37 17ZM97 40L86 14L75 16Q83 34 72 43V87L97 92Z",
};
export function Flat({
  c,
  face = 1,
  width,
  length,
}: {
  c: Concept;
  face?: number;
  width?: number;
  length?: number;
}) {
  const b = brief(c, null),
    category = conceptInfo(c).category,
    paths = sets[category] ?? sets.Atasan!;
  const palette: Record<string, string> = {
    Indigo: "#8ca6c4",
    Sage: "#adbd99",
    Soga: "#d8a77a",
    Arang: "#909b99",
    Gading: "#efe6cb",
  };
  const fill =
    palette[c.palette ?? ""] ??
    (c.material === "Denim" ? "#afc5d5" : "#b8d9cb");
  const scale = Math.min(
    1.06,
    Math.max(0.72, ((length ?? b.length) / (width ?? b.width)) * 0.8),
  );
  return (
    <svg
      viewBox="0 0 110 114"
      role="img"
      aria-label={
        ["", "Tampak depan", "Tampak belakang", "Panel konseptual"][face] +
        " " +
        category
      }
    >
      <g
        transform={"translate(5 5) scale(1 " + scale + ")"}
        fill="none"
        stroke="#194f45"
        strokeWidth="1.25"
        strokeLinejoin="round"
      >
        <path
          d={face === 3 ? (panels[category] ?? panels.Atasan) : paths[0]}
          fill={face === 3 ? "#f3e8d6" : fill}
        />
        <path
          d={face === 3 ? "M20 45v22m30 -22v22m32 -22v22" : paths[face]}
          strokeDasharray={face === 3 ? "3 2" : undefined}
        />
        {face === 1 && c.changes.includes("Tambah saku") && (
          <path d="M54 59h14v15H54z" fill="#fffcf4" />
        )}
        {face === 1 &&
          (c.material === "Batik" || c.changes.includes("Pasang perca")) && (
            <path d="M31 62l5 -5 5 5 -5 5Z" fill="#f2b843" />
          )}
      </g>
    </svg>
  );
}
