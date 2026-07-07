import { Toaster as Sonner } from "sonner";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, Loader2 } from "lucide-react";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      duration={3200}
      gap={10}
      offset={20}
      icons={{
        success: <CheckCircle2 className="h-4 w-4 text-foreground" strokeWidth={2} />,
        error: <AlertCircle className="h-4 w-4 text-destructive" strokeWidth={2} />,
        info: <Info className="h-4 w-4 text-foreground/70" strokeWidth={2} />,
        warning: <AlertTriangle className="h-4 w-4 text-foreground" strokeWidth={2} />,
        loading: <Loader2 className="h-4 w-4 animate-spin text-foreground/70" strokeWidth={2} />,
      }}
      toastOptions={{
        unstyled: false,
        classNames: {
          toast:
            "group toast pointer-events-auto flex items-start gap-3 rounded-xl border border-border/70 bg-background/95 backdrop-blur-md px-4 py-3.5 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.18)] text-foreground min-w-[320px]",
          title: "text-[13.5px] font-medium tracking-tight leading-snug",
          description: "text-[12.5px] text-muted-foreground leading-relaxed mt-0.5",
          icon: "shrink-0 mt-0.5",
          actionButton:
            "group-[.toast]:bg-foreground group-[.toast]:text-background group-[.toast]:rounded-md group-[.toast]:px-3 group-[.toast]:py-1 group-[.toast]:text-xs group-[.toast]:font-medium",
          cancelButton:
            "group-[.toast]:bg-transparent group-[.toast]:text-muted-foreground group-[.toast]:text-xs",
          closeButton:
            "group-[.toast]:bg-transparent group-[.toast]:border-0 group-[.toast]:text-muted-foreground hover:group-[.toast]:text-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
