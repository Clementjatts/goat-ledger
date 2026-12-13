import cards from "@/data/generated/share-cards.json";
import { ShareControl } from "@/components/ShareControl";

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Share cards</p>
      <div className="section-head">
        <h2>A card with the source still on it.</h2>
      </div>
      <p className="lede">Drawn from the committed ledger. Ronaldo is on the left. Messi is on the right.</p>
      <div className="card-gallery">
        {cards.map((card) => (
          <figure key={card.id} id={card.id}>
            <img src={card.image} alt={card.alt} width={1200} height={675} />
            <figcaption>
              <span>{card.title}</span>
              <ShareControl cardId={card.id} pathname={card.pages[0]} />
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
