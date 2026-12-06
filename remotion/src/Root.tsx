import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { RoosterTest } from "./tests/RoosterTest";
import { MikeShort, MIKE_FRAMES } from "./videos/mike/Mike";

export const Root: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MikeShort" component={MikeShort} durationInFrames={MIKE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RoosterTest" component={RoosterTest} durationInFrames={1} fps={30} width={2400} height={2200} />
  </>
);
