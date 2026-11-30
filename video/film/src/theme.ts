// Design system for "One request, two routes". Two families only: Mona Sans + Martian Mono.
// One colour per meaning, the same in 2D and in the Blender shots.
export const FONT = { sans: "Mona Sans", mono: "Martian Mono" };

export const C = {
  ink: "#15181E",        // text and outlines on paper
  paper: "#F2EDE3",      // the 2D world's paper
  paper2: "#E7E0D2",
  dark: "#100D0A",       // the 3D world's darkness (walnut in shadow)
  orange: "#E35205",     // the request and its pairs
  orangeSoft: "#F6C7A6",
  teal: "#1F8A84",       // served / gains
  tealSoft: "#CFE6E3",
  verm: "#C2410C",       // turned away / losses (always with a hatch or a mark)
  vermSoft: "#F7DCCF",
  slate: "#56677D",      // the network's links, old rules
  brass: "#C8963E",      // stations
  grey: "#6B6F78",       // labels, the paper's numbers
  white: "#FBF8F2",
};

export const W = 1920, H = 1080, FPS = 30;
// Safe areas: all text inside x 192-1728, y 108-808; y 840-972 is kept for captions.
export const SAFE = { x0: 192, x1: 1728, y0: 108, y1: 972, textMaxY: 808, capY0: 840, capY1: 972 };
export const MIN_PX = { title: 60, body: 40, label: 32, caption: 44 };

export const EASE = {
  enter: [0.22, 1, 0.36, 1] as const,
  camera: [0.65, 0, 0.35, 1] as const,
  exit: [0.55, 0, 1, 0.45] as const,
};
