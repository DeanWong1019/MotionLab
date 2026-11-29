import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

export function CopyIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g>
        <rect x="5.25" y="5.25" width="8.5" height="8.5" rx="2" fill="currentColor" fillOpacity="0.16" stroke="none" />
        <rect x="5.25" y="5.25" width="8.5" height="8.5" rx="2" />
        <path d="M3.5 10.75 L2.875 10.75 C2.53 10.75 2.25 10.47 2.25 10.125 L2.25 4.25 C2.25 3.145 3.145 2.25 4.25 2.25 L10.125 2.25 C10.47 2.25 10.75 2.53 10.75 2.875 L10.75 3.5" />
      </g>
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g>
        <path d="M2.75 8.5 L6.25 12 L13.25 4.5" />
      </g>
    </svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g>
        <circle cx="8" cy="8" r="6" fill="currentColor" fillOpacity="0.16" stroke="none" />
        <circle cx="8" cy="8" r="6" />
        <line x1="8" y1="5.25" x2="8" y2="8.75" />
        <circle cx="8" cy="11.15" r="1.056" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.867"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g transform="rotate(90 8 8)">
        <path d="M5.875 3.75 L10.125 8 L5.875 12.25" />
      </g>
    </svg>
  );
}

export function MaximizeIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.707"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g>
        <path d="M2.25 6 L2.25 3.25 C2.25 2.698 2.698 2.25 3.25 2.25 L6 2.25" />
        <path d="M10 2.25 L12.75 2.25 C13.302 2.25 13.75 2.698 13.75 3.25 L13.75 6" />
        <path d="M13.75 10 L13.75 12.75 C13.75 13.302 13.302 13.75 12.75 13.75 L10 13.75" />
        <path d="M6 13.75 L3.25 13.75 C2.698 13.75 2.25 13.302 2.25 12.75 L2.25 10" />
      </g>
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.707"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g transform="rotate(180 8 8)">
        <line x1="2.75" y1="8" x2="13.25" y2="8" />
        <path d="M8.5 3.25 L13.25 8 L8.5 12.75" />
      </g>
    </svg>
  );
}

export function CodeIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.707"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g>
        <path d="M5.25 4 L1.75 8 L5.25 12" />
        <path d="M10.75 4 L14.25 8 L10.75 12" />
        <line x1="9.25" y1="2.75" x2="6.75" y2="13.25" />
      </g>
    </svg>
  );
}

export function ExternalLinkIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.707"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g>
        <path d="M7 2.75 L4.75 2.75 C3.645 2.75 2.75 3.645 2.75 4.75 L2.75 11.25 C2.75 12.355 3.645 13.25 4.75 13.25 L11.25 13.25 C12.355 13.25 13.25 12.355 13.25 11.25 L13.25 9" />
        <line x1="7.5" y1="8.5" x2="13.25" y2="2.75" />
        <path d="M9.25 2.75 L13.25 2.75 L13.25 6.75" />
      </g>
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g>
        <line x1="3.75" y1="3.75" x2="12.25" y2="12.25" />
        <line x1="12.25" y1="3.75" x2="3.75" y2="12.25" />
      </g>
    </svg>
  );
}

export function CircleCheckIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g>
        <circle cx="8" cy="8" r="6" fill="currentColor" fillOpacity="0.16" stroke="none" />
        <circle cx="8" cy="8" r="6" />
        <path d="M5.25 8.25 L7.25 10.25 L10.75 6.25" />
      </g>
    </svg>
  );
}

export function LoaderCircleIcon(props: IconProps) {
  return (
    <svg
      className="ui-icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <g>
        <path d="M14 8 A6 6 0 1 1 8 2" />
      </g>
    </svg>
  );
}
