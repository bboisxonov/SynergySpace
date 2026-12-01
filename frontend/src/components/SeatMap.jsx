// Draws one seat per unit of capacity. Taken seats are filled in;
// if we know who is sitting there we show their initial.
//
//   <SeatMap capacity={4} taken={2} />                      -> list rows
//   <SeatMap capacity={4} people={currentTenants} large />  -> space page

const MAX_SEATS_DRAWN = 12; // big spaces would make a very long row

export default function SeatMap({ capacity, taken = 0, people = null, large = false }) {
  const takenCount = people ? people.length : taken;
  const seats = [];

  for (let i = 0; i < Math.min(capacity, MAX_SEATS_DRAWN); i++) {
    const person = people ? people[i] : null;
    const isTaken = i < takenCount;
    seats.push(
      <span
        key={i}
        className={`seat ${isTaken ? "seat-taken" : ""}`}
        title={person ? person.first_name || person.username : isTaken ? "Taken today" : "Free today"}
      >
        {person ? (person.first_name || person.username)[0].toUpperCase() : ""}
      </span>
    );
  }

  return (
    <div className={`seatmap ${large ? "seatmap-large" : ""}`}>
      <div className="seats" aria-hidden="true">
        {seats}
        {capacity > MAX_SEATS_DRAWN && <span className="small muted">+{capacity - MAX_SEATS_DRAWN}</span>}
      </div>
      <span className="seat-label">
        {capacity - takenCount > 0 ? `${capacity - takenCount} of ${capacity} seats free today` : "Full today"}
      </span>
    </div>
  );
}
