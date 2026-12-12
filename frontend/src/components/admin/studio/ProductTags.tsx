"use client";

import { Select } from "antd";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

export const PRODUCT_TAG_MAX_LENGTH = 40;

export const normalizeTag = (tag: string) => tag.trim().replace(/\s+/g, " ").toLowerCase();
const tagOptions = (tags: string[]) => tags.map((tag) => ({ label: tag, value: tag }));
const tagInput = { input: <input autoComplete="off" data-bwignore /> };

type Props = {
  id?: string;
  disabled?: boolean;
} & (
  | { mode: "add"; value: string[]; onChange: (value: string[]) => void }
  | { mode: "remove"; value: string[]; onChange: (value: string[]) => void; available: string[] }
);

/** Tag entry with suggestions from the tags already in use. */
export default function ProductTags(props: Props) {
  const { id, mode, disabled } = props;
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ query: string; tags: string[]; failed: boolean }>();
  const query = normalizeTag(search);
  const canSuggest = mode !== "remove" && !disabled && query.length <= PRODUCT_TAG_MAX_LENGTH;

  useEffect(() => {
    if (!canSuggest) return;
    let current = true;
    const timer = setTimeout(() => {
      api.get<{ tags: string[] }>("/admin/products/tags", { q: query }).then(
        ({ tags }) => { if (current) setResult({ query, tags, failed: false }); },
        () => { if (current) setResult({ query, tags: [], failed: true }); },
      );
    }, query ? 200 : 0);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [canSuggest, query]);

  const suggestions = result?.query === query ? result : undefined;
  const remote = {
    disabled,
    options: tagOptions(suggestions?.tags ?? []),
    loading: canSuggest && !suggestions,
    notFoundContent: suggestions?.failed ? "Could not load tags" : "No matching tags",
    showSearch: { searchValue: search, onSearch: setSearch, filterOption: false as const },
  };

  if (props.mode === "remove") {
    return (
      <Select<string[]>
        id={id}
        aria-label="Tags to remove"
        components={tagInput}
        mode="multiple"
        showSearch
        disabled={disabled}
        placeholder="Choose tags to remove"
        value={props.value}
        onChange={props.onChange}
        options={tagOptions(props.available)}
        style={{ width: "100%" }}
      />
    );
  }

  return (
    <Select<string[]>
      {...remote}
      id={id}
      aria-label="Tags"
      components={tagInput}
      mode="tags"
      open={open}
      onOpenChange={setOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing && (open || query)) {
          setOpen(false);
        }
      }}
      tokenSeparators={[","]}
      status={props.value.some((tag) => tag.length > PRODUCT_TAG_MAX_LENGTH) ? "error" : undefined}
      placeholder="Type a tag and press Enter"
      value={props.value}
      onChange={(tags) => {
        props.onChange([...new Set(tags.map(normalizeTag).filter(Boolean))]);
        setSearch("");
      }}
      style={{ width: "100%" }}
    />
  );
}
