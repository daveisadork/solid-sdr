import * as FileFieldPrimitive from "@kobalte/core/file-field";
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import { isFunction } from "@kobalte/utils";
import { cva } from "class-variance-authority";
import type { JSX, ValidComponent } from "solid-js";
import { children } from "solid-js";
import { omit } from "~/lib/solid2";
import { cn } from "~/lib/utils";

type FileFieldProps<T extends ValidComponent = "div"> =
  FileFieldPrimitive.FileFieldRootProps<T> & {
    class?: string | undefined;
    children?:
      | JSX.Element
      | ((context: FileFieldPrimitive.FileFieldContextValue) => JSX.Element);
  };

type FileFieldChildProps = Pick<FileFieldProps, "children">;

const FileFieldChild = (props: FileFieldChildProps) => {
  const context = FileFieldPrimitive.useFileFieldContext();
  const resolvedChildren = children(() => {
    const body = props.children;
    return isFunction(body) ? body(context) : body;
  });

  return <>{resolvedChildren()}</>;
};
const FileField = <T extends ValidComponent = "div">(
  props: PolymorphicProps<T, FileFieldProps<T>>,
) => {
  const others = omit(props as FileFieldProps, "children", "class");
  return (
    <FileFieldPrimitive.Root
      class={cn("flex flex-col gap-1", props.class)}
      {...others}
    >
      <FileFieldChild>{props.children}</FileFieldChild>
    </FileFieldPrimitive.Root>
  );
};

const labelVariants = cva(
  "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
  {
    variants: {
      variant: {
        label: "data-[invalid]:text-destructive",
        description: "font-normal text-muted-foreground",
        error: "text-xs text-destructive",
      },
    },
    defaultVariants: {
      variant: "label",
    },
  },
);

type FileFieldLabelProps<T extends ValidComponent = "label"> =
  FileFieldPrimitive.FileFieldLabelProps<T> & { class?: string | undefined };

const FileFieldLabel = <T extends ValidComponent = "label">(
  props: PolymorphicProps<T, FileFieldLabelProps<T>>,
) => {
  const others = omit(props as FileFieldLabelProps, "class");
  return (
    <FileFieldPrimitive.Label
      class={cn(labelVariants(), props.class)}
      {...others}
    />
  );
};

type FileFieldDescriptionProps<T extends ValidComponent = "div"> =
  FileFieldPrimitive.FileFieldDescriptionProps<T> & {
    class?: string | undefined;
  };

const FileFieldDescription = <T extends ValidComponent = "div">(
  props: PolymorphicProps<T, FileFieldDescriptionProps<T>>,
) => {
  const others = omit(props as FileFieldDescriptionProps, "class");
  return (
    <FileFieldPrimitive.Description
      class={cn(labelVariants({ variant: "description" }), props.class)}
      {...others}
    />
  );
};

type FileFieldErrorMessageProps<T extends ValidComponent = "div"> =
  FileFieldPrimitive.FileFieldErrorMessageProps<T> & {
    class?: string | undefined;
  };

const FileFieldErrorMessage = <T extends ValidComponent = "div">(
  props: PolymorphicProps<T, FileFieldErrorMessageProps<T>>,
) => {
  const others = omit(props as FileFieldErrorMessageProps, "class");
  return (
    <FileFieldPrimitive.ErrorMessage
      class={cn(labelVariants({ variant: "error" }), props.class)}
      {...others}
    />
  );
};

const FileFieldTrigger = FileFieldPrimitive.Trigger;
const FileFieldHiddenInput = FileFieldPrimitive.HiddenInput;
const FileFieldItemDeleteTrigger = FileFieldPrimitive.ItemDeleteTrigger;

type FileFieldDropzoneProps<T extends ValidComponent = "div"> =
  FileFieldPrimitive.FileFieldDropzoneProps<T> & { class?: string | undefined };

const FileFieldDropzone = <T extends ValidComponent = "div">(
  props: PolymorphicProps<T, FileFieldDropzoneProps<T>>,
) => {
  const others = omit(props as FileFieldDropzoneProps, "class");
  return (
    <FileFieldPrimitive.Dropzone
      class={cn(
        "rounded-lg border border-input shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 data-[dragging=true]:ring-2 data-[dragging=true]:ring-ring data-[dragging=true]:ring-offset-2 p-4",
        props.class,
      )}
      {...others}
    />
  );
};

type FileFieldItemListProps<T extends ValidComponent = "ul"> =
  FileFieldPrimitive.FileFieldItemListProps<T> & { class?: string | undefined };

const FileFieldItemList = <T extends ValidComponent = "ul">(
  props: PolymorphicProps<T, FileFieldItemListProps<T>>,
) => {
  const others = omit(props as FileFieldItemListProps, "class");
  return (
    <FileFieldPrimitive.ItemList
      class={cn("flex flex-col gap-2 overflow-hidden", props.class)}
      {...others}
    />
  );
};

type FileFieldItemProps<T extends ValidComponent = "li"> =
  FileFieldPrimitive.FileFieldItemRootProps<T> & { class?: string | undefined };

const FileFieldItem = <T extends ValidComponent = "li">(
  props: PolymorphicProps<T, FileFieldItemProps<T>>,
) => {
  const others = omit(props as FileFieldItemProps, "class");
  return (
    <FileFieldPrimitive.Item
      class={cn("flex items-center gap-3", props.class)}
      {...others}
    />
  );
};

type FileFieldItemNameProps<T extends ValidComponent = "span"> =
  FileFieldPrimitive.FileFieldItemNameProps<T> & { class?: string | undefined };

const FileFieldItemName = <T extends ValidComponent = "span">(
  props: PolymorphicProps<T, FileFieldItemNameProps<T>>,
) => {
  const others = omit(props as FileFieldItemNameProps, "class");
  return (
    <FileFieldPrimitive.ItemName
      class={cn("text-sm font-medium truncate", props.class)}
      {...others}
    />
  );
};

type FileFieldItemSizeProps<T extends ValidComponent = "span"> =
  FileFieldPrimitive.FileFieldItemSizeProps<T> & { class?: string | undefined };

const FileFieldItemSize = <T extends ValidComponent = "span">(
  props: PolymorphicProps<T, FileFieldItemSizeProps<T>>,
) => {
  const others = omit(props as FileFieldItemSizeProps, "class");
  return (
    <FileFieldPrimitive.ItemSize
      class={cn("text-xs text-muted-foreground shrink-0", props.class)}
      {...others}
    />
  );
};

type FileFieldItemPreviewProps<T extends ValidComponent = "div"> =
  FileFieldPrimitive.FileFieldItemPreviewProps<T> & {
    class?: string | undefined;
  };

const FileFieldItemPreview = <T extends ValidComponent = "div">(
  props: PolymorphicProps<T, FileFieldItemPreviewProps<T>>,
) => {
  const others = omit(props as FileFieldItemPreviewProps, "class");
  return (
    <FileFieldPrimitive.ItemPreview
      class={cn("shrink-0", props.class)}
      {...others}
    />
  );
};

type FileFieldItemPreviewImageProps<T extends ValidComponent = "img"> =
  FileFieldPrimitive.FileFieldItemPreviewImageProps<T> & {
    class?: string | undefined;
  };

const FileFieldItemPreviewImage = <T extends ValidComponent = "img">(
  props: PolymorphicProps<T, FileFieldItemPreviewImageProps<T>>,
) => {
  const others = omit(props as FileFieldItemPreviewImageProps, "class");
  return (
    <FileFieldPrimitive.ItemPreviewImage
      class={cn("size-10 rounded-md object-cover", props.class)}
      {...others}
    />
  );
};

export {
  FileField,
  FileFieldDescription,
  FileFieldDropzone,
  FileFieldErrorMessage,
  FileFieldHiddenInput,
  FileFieldItem,
  FileFieldItemDeleteTrigger,
  FileFieldItemList,
  FileFieldItemName,
  FileFieldItemPreview,
  FileFieldItemPreviewImage,
  FileFieldItemSize,
  FileFieldLabel,
  FileFieldTrigger,
};
