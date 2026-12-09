import { Link } from "react-router-dom";
import SeatMap from "./SeatMap";
import { Stars } from "./Stars";
import { getSpaceImage, getWorkspaceType, isDemoSpace } from "../data/spacePresentation";

export default function SpaceRow({ space }) {
  return (
    <Link to={`/spaces/${space.id}`} className="space-row">
      <img
        className="space-image"
        src={getSpaceImage(space)}
        alt={`Illustrative ${getWorkspaceType(space) || "coworking"} workspace`}
        loading="lazy"
      />
      <div className="space-row-main">
        {getWorkspaceType(space) && <span className="workspace-type">{getWorkspaceType(space)}</span>}
        <h3>{space.title}</h3>
        <p className="muted small">{space.city}{space.address && `, ${space.address}`}</p>
        <Stars value={space.avg_rating} count={space.rating_count} />
        {isDemoSpace(space) && <span className="demo-label">Fictional demo listing</span>}
      </div>
      <SeatMap capacity={space.capacity} taken={space.seats_taken} />
      <p className="price">¥{Number(space.price_per_day).toFixed(0)}<span className="small muted"> / day</span></p>
    </Link>
  );
}
