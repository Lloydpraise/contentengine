import { short } from "../lib/look.js";
import Icon from "./Icon.jsx";
import IdeaFace from "./IdeaFace.jsx";

/** A square tile for Explore / Saved / Board grids, like Instagram's grid. */
export default function Tile({ idea, status, onOpen }) {
  return (
    <button type="button" className="ce-tile" onClick={onOpen} aria-label={`Open idea: ${idea.idea}`}>
      <IdeaFace idea={idea} compact />
      <span className="ce-tile-kind" aria-hidden="true">
        <Icon name={idea.kind === "video" ? "play" : "image"} size={15} fill={idea.kind === "video"} weight="r" />
      </span>
      {status && status !== "Idea" && <span className={`ce-tile-status s-${status.toLowerCase()}`}>{status}</span>}
      <span className="ce-tile-hover" aria-hidden="true">
        <span><Icon name="heart" size={18} fill /> {short(idea.likes)}</span>
        <span><Icon name="send" size={18} fill /> {short(idea.shares)}</span>
      </span>
    </button>
  );
}
