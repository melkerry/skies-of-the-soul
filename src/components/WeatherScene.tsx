import type { CSSProperties } from "react";
import type { MoodId } from "@/lib/skymood";

type SceneStyle = CSSProperties & Record<`--${string}`, string | number>;

function styleFor(index: number, count: number): SceneStyle {
  return {
    "--left": `${((index * 47 + 7) % 108) - 4}%`,
    "--top": `${(index * 31 + 9) % 92}%`,
    "--delay": `${-((index * 0.73) % 9)}s`,
    "--duration": `${7 + ((index * 13) % 8)}s`,
    "--size": `${5 + ((index * 7 + count) % 9)}px`,
    "--drift": `${-35 + ((index * 29) % 70)}px`,
  };
}

function Clouds({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <span
      className={`scene-cloud scene-cloud-${index % 3}`}
      key={index}
      style={styleFor(index, count)}
    />
  ));
}

export function WeatherScene({ mood }: { mood: MoodId }) {
  return (
    <div className={`sky-scene scene-${mood}`} aria-hidden="true" key={mood}>
      <div className="scene-haze scene-haze-one" />
      <div className="scene-haze scene-haze-two" />

      {mood === "sunny" && (
        <>
          <div className="scene-sun-glow" />
          {Array.from({ length: 16 }, (_, index) => (
            <span className="scene-sunbeam" key={index} style={styleFor(index, 16)} />
          ))}
        </>
      )}

      {mood === "breezy" && (
        <>
          <Clouds count={6} />
          {Array.from({ length: 15 }, (_, index) => (
            <span className="scene-petal" key={index} style={styleFor(index, 15)} />
          ))}
        </>
      )}

      {mood === "rain" && (
        <>
          <Clouds count={4} />
          <div className="rain-field">
            {Array.from({ length: 42 }, (_, index) => (
              <span className="scene-raindrop" key={index} style={styleFor(index, 42)} />
            ))}
          </div>
        </>
      )}

      {mood === "star" && (
        <>
          <svg className="scene-moon" viewBox="0 0 140 140">
            <path d="M96 12C61 15 37 43 41 76c4 34 35 57 67 49-18 23-53 31-82 14C-8 119-18 70 5 35 25 4 61-5 96 12Z" />
          </svg>
          {Array.from({ length: 46 }, (_, index) => (
            <span
              className={`scene-star scene-star-${index % 4}`}
              key={index}
              style={styleFor(index, 46)}
            />
          ))}
        </>
      )}

      {mood === "cloudy" && (
        <>
          <div className="scene-shy-sun" />
          <Clouds count={8} />
        </>
      )}

      {mood === "rainbow" && (
        <>
          <svg className="scene-rainbow" viewBox="0 0 600 340">
            <path d="M60 320a240 240 0 0 1 480 0" className="rainbow-one" />
            <path d="M92 320a208 208 0 0 1 416 0" className="rainbow-two" />
            <path d="M124 320a176 176 0 0 1 352 0" className="rainbow-three" />
            <path d="M156 320a144 144 0 0 1 288 0" className="rainbow-four" />
          </svg>
          {Array.from({ length: 24 }, (_, index) => (
            <span className="scene-sparkle" key={index} style={styleFor(index, 24)} />
          ))}
        </>
      )}
    </div>
  );
}
