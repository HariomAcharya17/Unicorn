import type { ComponentProps, MouseEvent } from "react";
import { navigate } from "../lib/router";

/** A link to another page of this site. */
export default function Link({ href = "/", onClick, ...rest }: ComponentProps<"a">) {
  function go(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    void navigate(href);
  }
  return <a href={href} onClick={go} {...rest} />;
}
