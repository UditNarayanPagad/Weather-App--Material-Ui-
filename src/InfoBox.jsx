const ridge = (height, color, seed) => {
  const points = Array.from({ length: 201 }, (_, i) => {
    const x = i * 6;
    return (
      x + "," + (height(x) + Math.sin(i * seed) * 2 + Math.cos(i * 0.7) * 3)
    );
  });
  return <polygon fill={color} points={`0,350 ${points.join(" ")} 1200,350`} />;
};

export default function Landscape() {
  return (
    <svg
      className="scene"
      viewBox="0 0 1200 350"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#4299ef" />
          <stop offset=".72" stopColor="#bdeaff" />
          <stop offset="1" stopColor="#ffeed5" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="#fff4bc" />
          <stop offset="1" stopColor="#fffcdf" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lake" x2="0" y2="1">
          <stop stopColor="#9bdef8" />
          <stop offset="1" stopColor="#418ed0" />
        </linearGradient>
        <path
          id="pine"
          d="M0 0l-10 0 6-10h-4l6-11h-3l5-13 5 13H2l6 11H4L10 0Z"
        />
        <path
          id="cloud"
          d="M0 0Q10-18 48-17Q75-65 118-28Q152-38 169-10Q202-9 220 0Z"
        />
      </defs>
      <path fill="url(#sky)" d="M0 0H1200V350H0Z" />
      <circle cx="865" cy="108" r="144" fill="url(#halo)" />
      <circle cx="865" cy="108" r="46" fill="#fff9d5" />
      <g fill="white" opacity=".55" className="drift">
        <use href="#cloud" transform="translate(525 103) scale(.87 .64)" />
        <use href="#cloud" transform="translate(952 73) scale(1.25 .92)" />
        <use href="#cloud" transform="translate(762 149) scale(.64 .39)" />
      </g>
      <g fill="none" stroke="#265793" strokeWidth="2.5">
        <path d="M716 67q9 0 13 7q3-9 12-11M752 85q6-1 10 5q2-6 9-8M690 87q6 0 9 5q3-6 9-7" />
      </g>
      {ridge(
        (x) => 185 + 32 * Math.sin(x / 55) + 14 * Math.cos(x / 23),
        "#87bde5",
        3,
      )}
      {ridge(
        (x) => 209 + 26 * Math.sin(x / 76) - Math.max(0, x - 970) * 0.46,
        "#5298d4",
        1.8,
      )}
      {ridge(
        (x) => 254 - Math.abs(x - 830) * 0.24 + 13 * Math.cos(x / 46),
        "#337dbb",
        2.4,
      )}
      <path fill="url(#lake)" d="M0 249H1200V350H0Z" />
      {Array.from({ length: 56 }, (_, i) => (
        <rect
          key={i}
          x={865 + Math.sin(i * 9) * i * 3}
          y={250 + i * 1.8}
          width={8 + (i % 6) * 7}
          height="1.5"
          rx="1"
          fill="#fff"
          opacity=".46"
        />
      ))}
      {[0, 1].map((side) => {
        const y = (x) =>
          side
            ? 342 - (x - 946) * 0.62 + 9 * Math.sin(x / 35)
            : 314 + (x - 700) * 0.39 + 9 * Math.sin(x / 32);
        return (
          <g key={side} fill="#124b83">
            {ridge(y, "#124b83", 2)}
            {Array.from({ length: 120 }, (_, i) => {
              const x = side ? 940 + i * 2.3 : 820 - i * 3;
              return (
                <use
                  key={i}
                  href="#pine"
                  transform={`translate(${x} ${y(x) + 6}) scale(${0.25 + (i / 96) * (1 + Math.sin(i * 8) * 0.65)})`}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
