import type { ComponentProps } from "@solidjs/web";
import type { Component } from "solid-js";
import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";

const Table: Component<ComponentProps<"table">> = (props) => {
  const others = omit(props, "class");
  return (
    <div
      class={cn(
        "relative rounded-md clip-path-md border overflow-x-auto bg-background text-sm",
        props.class,
      )}
    >
      <table
        class={cn("relative w-full caption-bottom", props.class)}
        {...others}
      />
    </div>
  );
};

const TableHeader: Component<
  ComponentProps<"thead"> & { sticky?: boolean | undefined }
> = (props) => {
  const others = omit(props, "class", "sticky");
  return (
    <thead
      class={cn(
        props.sticky
          ? "sticky top-0 fancy-bg-background shadow-[inset_0_-1px_0_var(--color-border)] [&_tr]:border-none"
          : "[&_tr]:border-b",
        props.class,
      )}
      {...others}
    />
  );
};

const TableBody: Component<ComponentProps<"tbody">> = (props) => {
  const others = omit(props, "class");
  return (
    <tbody class={cn("[&_tr:last-child]:border-0", props.class)} {...others} />
  );
};

const TableFooter: Component<ComponentProps<"tfoot">> = (props) => {
  const others = omit(props, "class");
  return (
    <tfoot
      class={cn("bg-primary font-medium text-primary-foreground", props.class)}
      {...others}
    />
  );
};

const TableRow: Component<ComponentProps<"tr">> = (props) => {
  const others = omit(props, "class");
  return (
    <tr
      class={cn(
        "border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
        props.class,
      )}
      {...others}
    />
  );
};

const TableHead: Component<ComponentProps<"th">> = (props) => {
  const others = omit(props, "class");
  return (
    <th
      class={cn(
        "h-10 px-2 text-left align-middle font-medium text-muted-foreground has-[[role=checkbox]]:pr-0",
        props.class,
      )}
      {...others}
    />
  );
};

const TableCell: Component<ComponentProps<"td">> = (props) => {
  const others = omit(props, "class");
  return (
    <td
      class={cn("p-2 align-middle has-[[role=checkbox]]:pr-0", props.class)}
      {...others}
    />
  );
};

const TableCaption: Component<ComponentProps<"caption">> = (props) => {
  const others = omit(props, "class");
  return (
    <caption
      class={cn("mt-4 text-sm text-muted-foreground", props.class)}
      {...others}
    />
  );
};

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
};
