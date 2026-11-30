import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import { FONT } from "./theme";
export { FONT };
export const fontsReady = Promise.all([
  loadFont({ family: FONT.sans, url: staticFile("fonts/MonaSans.ttf"), weight: "200 900" }),
  loadFont({ family: FONT.mono, url: staticFile("fonts/MartianMono.ttf"), weight: "100 800" }),
]);
