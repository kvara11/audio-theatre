import React from "react";
import { Composition, Still } from "remotion";
import { Card, type CardProps } from "./Card";
import { Poster } from "./Poster";
import { Trailer, type TrailerProps } from "./Trailer";
const FPS = 30, T: TrailerProps = { audio: "trailer-30.wav", lines: [], breakAt: null, titleAt: 1, duration: 8, date: "თარიღი მალე" }, C: CardProps = { who: "darispan", about: "", text: "", voice: "", audio: null, levels: [], duration: 5 };
const meta = ({ props }: { props: { duration: number } }) => ({ durationInFrames: Math.ceil(props.duration * FPS) });
export const RemotionRoot: React.FC = () => <>
  <Composition id="trailer-vertical" component={Trailer} width={1080} height={1920} fps={FPS} durationInFrames={240} defaultProps={T} calculateMetadata={meta} />
  <Composition id="trailer-horizontal" component={Trailer} width={1920} height={1080} fps={FPS} durationInFrames={240} defaultProps={T} calculateMetadata={meta} />
  <Composition id="card" component={Card} width={1080} height={1350} fps={FPS} durationInFrames={150} defaultProps={C} calculateMetadata={meta} />
  <Still id="poster" component={Poster} width={1754} height={2480} defaultProps={{ date: "თარიღი მალე", url: "" }} />
</>;
