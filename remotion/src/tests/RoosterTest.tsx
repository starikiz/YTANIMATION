import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen } from "../videos/mike/toon";
import { drawRooster, RoosterPose, fxBrainCard, fxDropper, fxGurgle } from "../videos/mike/rooster";

const poses: [RoosterPose, boolean, number][] = [["stand", true, 0], ["stand", false, 0], ["walk", false, 0.25], ["peck", false, 0.25], ["preen", false, 0], ["crow", false, 0], ["flap", false, 0.1], ["sit", false, 0]];
export const RoosterTest: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.fillStyle = "#8fb8e0"; g.fillRect(0, 0, 2400, 2200);
    poses.forEach(([pose, head, ph], i) => {
      g.setTransform(1, 0, 0, 1, (i % 4) * 600, Math.floor(i / 4) * 1000);
      drawRooster(new Pen(g), { pose, head, phase: ph });
    });
    g.setTransform(1, 0, 0, 1, 0, 2000); fxDropper(new Pen(g));
    g.setTransform(0.4, 0, 0, 0.4, 600, 2000); fxBrainCard(new Pen(g), 0.3);
    g.setTransform(1, 0, 0, 1, 1000, 1950); fxGurgle(new Pen(g), 0.8);
  }, []);
  return <AbsoluteFill><canvas ref={ref} width={2400} height={2200} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>;
};
