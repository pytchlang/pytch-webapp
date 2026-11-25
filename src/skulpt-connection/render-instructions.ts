export interface ImageRenderInstruction {
  kind: "RenderImage";
  x: number;
  y: number;
  scale: number;
  rotation: number;
  image: HTMLImageElement;
  image_cx: number;
  image_cy: number;
}

export interface SpeechBubbleRenderInstruction {
  kind: "RenderSpeechBubble";
  speaker_id: number;

  // Unique across all speakers.  Identifies the utterance, so can be
  // compared with the speech_id of a question's IntendedPromptLocation.
  speech_id: number;

  content: string;
  tip_x: number;
  tip_y: number;
}

export interface AttributeWatcherRenderInstruction {
  kind: "RenderAttributeWatcher";
  key: string;
  label: string;
  value: string;
  position: Array<number | null>;
}

export type RenderInstruction =
  | ImageRenderInstruction
  | SpeechBubbleRenderInstruction
  | AttributeWatcherRenderInstruction;
