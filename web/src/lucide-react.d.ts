declare module "lucide-react" {
  import * as React from "react";

  export type LucideProps = React.SVGProps<SVGSVGElement> & {
    size?: string | number;
    strokeWidth?: string | number;
    absoluteStrokeWidth?: boolean;
  };

  export type LucideIcon = React.ForwardRefExoticComponent<
    Omit<LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>
  >;

  export const AlertTriangle: LucideIcon;
  export const ArrowRight: LucideIcon;
  export const Boxes: LucideIcon;
  export const CalendarDays: LucideIcon;
  export const Check: LucideIcon;
  export const CheckCircle2: LucideIcon;
  export const GitBranch: LucideIcon;
  export const Globe: LucideIcon;
  export const LibraryBig: LucideIcon;
  export const LoaderCircle: LucideIcon;
  export const MapPinned: LucideIcon;
  export const Orbit: LucideIcon;
  export const PlugZap: LucideIcon;
  export const Plus: LucideIcon;
  export const RotateCcw: LucideIcon;
  export const Search: LucideIcon;
  export const SearchCode: LucideIcon;
  export const Sparkles: LucideIcon;
  export const WandSparkles: LucideIcon;
  export const Workflow: LucideIcon;
  export const X: LucideIcon;
}
