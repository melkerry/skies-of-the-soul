import { useId } from "react";
import type { MoodId } from "@/lib/skymood";

interface WeatherIconProps {
  mood: MoodId;
  className?: string;
}

export function WeatherIcon({ mood, className = "" }: WeatherIconProps) {
  const gradientId = `sky-${useId().replace(/:/g, "")}`;

  return (
    <svg
      viewBox="0 0 120 120"
      className={`weather-art weather-art-${mood} ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className={`gradient-a-${mood}`} />
          <stop offset="1" className={`gradient-b-${mood}`} />
        </linearGradient>
      </defs>

      {mood === "sunny" && (
        <g className="icon-float">
          <g className="sun-rays">
            {Array.from({ length: 8 }, (_, index) => (
              <path key={index} d="M60 7v11" transform={`rotate(${index * 45} 60 58)`} />
            ))}
          </g>
          <circle cx="60" cy="58" r="33" fill={`url(#${gradientId})`} className="sun-body" />
          <ellipse cx="45" cy="63" rx="5" ry="3" className="cheek" />
          <ellipse cx="75" cy="63" rx="5" ry="3" className="cheek" />
          <path d="M48 54v3M72 54v3" className="face-line face-eyes" />
          <path d="M53 64c3 6 11 6 14 0" className="face-line" />
          <path d="M94 22v10M89 27h10" className="spark-line" />
        </g>
      )}

      {mood === "breezy" && (
        <g className="icon-drift">
          <path
            d="M28 78c-12 0-20-7-20-18 0-10 8-18 20-19C32 27 44 17 60 17c16 0 29 10 33 25 12 0 20 8 20 18 0 11-9 18-23 18H28Z"
            fill={`url(#${gradientId})`}
            className="cloud-body"
          />
          <path d="M46 55c2-3 5-3 7 0M68 55c2-3 5-3 7 0" className="face-line" />
          <path d="M55 63c3 4 8 4 11 0" className="face-line" />
          <ellipse cx="42" cy="63" rx="5" ry="3" className="cheek" />
          <ellipse cx="79" cy="63" rx="5" ry="3" className="cheek" />
          <path
            d="M18 91h47c11 0 11-12 3-12-5 0-7 3-7 5M30 101h60c10 0 10-11 3-11"
            className="wind-line"
          />
          <path d="M98 28c8-8 15-3 12 4-3 6-10 7-12-4Z" className="little-leaf" />
        </g>
      )}

      {mood === "rain" && (
        <g className="icon-float">
          <path
            d="M28 70c-12 0-20-7-20-17 0-9 8-17 20-18C32 22 44 12 60 12c16 0 29 10 33 24 12 0 20 8 20 17 0 10-9 17-23 17H28Z"
            fill={`url(#${gradientId})`}
            className="cloud-body"
          />
          <path d="M45 48v3M74 48v3" className="face-line face-eyes" />
          <path d="M54 62c3-3 8-3 11 0" className="face-line" />
          <ellipse cx="41" cy="57" rx="5" ry="3" className="cheek" />
          <ellipse cx="79" cy="57" rx="5" ry="3" className="cheek" />
          <g className="rain-drops">
            <path d="M33 82c0 0-6 8-6 12a6 6 0 0 0 12 0c0-4-6-12-6-12Z" />
            <path d="M61 78c0 0-7 10-7 15a7 7 0 0 0 14 0c0-5-7-15-7-15Z" />
            <path d="M89 84c0 0-5 7-5 10a5 5 0 0 0 10 0c0-3-5-10-5-10Z" />
          </g>
          <path d="M35 109c14 4 35 4 50 0" className="puddle-line" />
        </g>
      )}

      {mood === "star" && (
        <g className="icon-float">
          <path
            d="M80 13C56 15 40 34 43 57c3 24 25 41 48 35-13 17-38 23-59 11C8 90 1 56 18 31 32 10 57 4 80 13Z"
            fill={`url(#${gradientId})`}
            className="moon-body"
          />
          <path d="M38 51c2-3 5-3 7 0M57 48c2-3 5-3 7 0" className="face-line" />
          <path d="M46 59c3 4 8 4 11 0" className="face-line" />
          <ellipse cx="34" cy="59" rx="5" ry="3" className="cheek" />
          <ellipse cx="66" cy="57" rx="5" ry="3" className="cheek" />
          <g className="icon-stars">
            <path d="m91 28 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z" />
            <path d="m101 66 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" />
            <path d="m77 88 2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" />
          </g>
        </g>
      )}

      {mood === "cloudy" && (
        <g className="icon-float">
          <g className="shy-sun">
            <circle cx="79" cy="37" r="23" fill={`url(#${gradientId})`} />
            <path d="M79 5v7M105 15l-5 5M111 42h-8M52 16l5 5" className="sun-small-rays" />
          </g>
          <path
            d="M27 91c-12 0-20-7-20-18 0-10 8-18 20-19C31 40 43 30 59 30c16 0 29 10 33 25 12 0 20 8 20 18 0 11-9 18-23 18H27Z"
            className="cloud-body cloud-front"
          />
          <path d="M44 69c2-3 5-3 7 0M67 69c2-3 5-3 7 0" className="face-line" />
          <path d="M55 78h8" className="face-line" />
          <ellipse cx="40" cy="77" rx="5" ry="3" className="cheek" />
          <ellipse cx="78" cy="77" rx="5" ry="3" className="cheek" />
          <path d="m104 88 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" className="little-star" />
        </g>
      )}

      {mood === "rainbow" && (
        <g className="icon-float">
          <g className="rainbow-arcs">
            <path d="M15 76a45 45 0 0 1 90 0" className="rainbow-one" />
            <path d="M24 76a36 36 0 0 1 72 0" className="rainbow-two" />
            <path d="M33 76a27 27 0 0 1 54 0" className="rainbow-three" />
            <path d="M42 76a18 18 0 0 1 36 0" className="rainbow-four" />
          </g>
          <path
            d="M10 79c-7 0-10-5-8-10 2-4 6-6 11-5 2-8 8-12 15-11 8 0 13 5 14 12 7 0 11 4 11 9 0 3-3 5-8 5H10Z"
            className="rainbow-cloud"
          />
          <path
            d="M78 82c-6 0-9-4-8-9 1-5 6-7 11-6 2-8 8-12 16-11 7 1 12 6 13 13 6 1 9 4 9 8 0 3-3 5-8 5H78Z"
            className="rainbow-cloud"
          />
          <path
            d="M48 78c-7 0-11-4-10-10 1-5 5-8 11-7 2-8 8-12 16-11 8 1 13 6 14 13 7 0 11 4 11 9 0 4-3 6-9 6H48Z"
            className="rainbow-cloud rainbow-cloud-front"
          />
          <path d="M55 68c2-3 4-3 6 0M70 68c2-3 4-3 6 0" className="face-line" />
          <path d="M61 75c3 4 7 4 10 0" className="face-line" />
          <ellipse cx="52" cy="75" rx="4" ry="2.5" className="cheek" />
          <ellipse cx="79" cy="75" rx="4" ry="2.5" className="cheek" />
          <g className="icon-stars">
            <path d="m98 21 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" />
            <path d="m22 25 2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" />
          </g>
        </g>
      )}
    </svg>
  );
}
