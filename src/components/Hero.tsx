import crestLeft from '../assets/crest-left.png';
import crestRight from '../assets/crest-right.png';

/**
 * The page banner. Markup is a faithful port of the original static HTML,
 * including the `aria-hidden` wrappers around the crests — they are decorative,
 * since the parish name is in the text beside them.
 *
 * The two crests were inline base64 in the original file, 75KB of its 190KB.
 * As real files Vite hashes and caches them separately, and they no longer
 * block HTML parse.
 */
export function Hero() {
  return (
    <div className="hero">
      <div className="wrap">
        <div className="hero-inner">
          <div className="crest" aria-hidden="true">
            <img src={crestLeft} alt="Giáo Lý logo" className="crest-img" />
          </div>
          <div className="hero-text">
            <div className="eyebrow">Vietnamese Martyrs Parish · Giáo Lý Program</div>
            <h1 className="serif">
              Forming Minds &amp;
              <br />
              Hearts To Serve
            </h1>
            <p className="sub">A Growth Path for Passing on Our Faith</p>
          </div>
          <div className="crest" aria-hidden="true">
            <img src={crestRight} alt="Vietnamese Martyrs Parish crest" className="crest-img" />
          </div>
        </div>
      </div>
    </div>
  );
}
