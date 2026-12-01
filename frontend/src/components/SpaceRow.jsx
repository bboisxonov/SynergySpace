import { Link } from "react-router-dom";
import SeatMap from "./SeatMap";
import { Stars } from "./Stars";

export default function SpaceRow({ space }) {
  return (
    <Link to={`/spaces/${space.id}`} className="space-row">
      <div className="space-row-main">
        <h3>{space.title}</h3>
        <p className="muted small">{space.city}{space.address && `, ${space.address}`}</p>
        <Stars value={space.avg_rating} count={space.rating_count} />
      </div>
      <SeatMap capacity={space.capacity} taken={space.seats_taken} />
      <p className="price">¥{Number(space.price_per_day).toFixed(0)}<span className="small muted"> / day</span></p>
    </Link>
  );
}
