"use client";

import { useEffect } from "react";

// Prevents React DOM reconciliation crashes when browser auto-translate (e.g. Google Translate)
// wraps text nodes inside <font> tags.
export function GoogleTranslateDomGuard() {
  useEffect(() => {
    if (typeof Node === "undefined") return;
    const origRemoveChild = Node.prototype.removeChild;
    const origInsertBefore = Node.prototype.insertBefore;

    Node.prototype.removeChild = function <T extends Node>(child: T): T {
      if (child && child.parentNode !== this) {
        return child;
      }
      return origRemoveChild.call(this, child) as T;
    };

    Node.prototype.insertBefore = function <T extends Node>(newNode: T, refNode: Node | null): T {
      if (refNode && refNode.parentNode !== this) {
        return newNode;
      }
      return origInsertBefore.call(this, newNode, refNode) as T;
    };

    return () => {
      Node.prototype.removeChild = origRemoveChild;
      Node.prototype.insertBefore = origInsertBefore;
    };
  }, []);

  return null;
}
