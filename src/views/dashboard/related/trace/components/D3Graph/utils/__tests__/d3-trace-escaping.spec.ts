/**
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import ListGraph from "../d3-trace-list";
import TraceMap from "../d3-trace-tree";

vi.mock("d3-tip", () => {
  return {
    default: () => {
      let htmlFn: ((d: any) => string) | null = null;
      const tip: any = () => {};
      tip.attr = () => tip;
      tip.offset = () => tip;
      tip.html = (fn?: (d: any) => string) => {
        if (fn) {
          htmlFn = fn;
          return tip;
        }
        return htmlFn;
      };
      tip.show = () => {};
      tip.hide = () => {};
      return tip;
    },
  };
});

describe("D3 trace view HTML escaping", () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = "";
    container = document.createElement("div");
    container.className = "trace-test-host";
    container.getBoundingClientRect = () =>
      ({
        width: 800,
        height: 400,
        top: 0,
        left: 0,
        bottom: 400,
        right: 800,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect);
    document.body.appendChild(container);
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("renders span labels as plain text in ListGraph rows and escapes tooltips", () => {
    const graph = new ListGraph({ el: container, handleSelectSpan: vi.fn() });
    const tipHtml = (graph as any).tip.html()({
      data: {
        label: '<img src=x onerror="xss">',
        dur: 5,
        startTime: 10,
        endTime: 20,
      },
    });
    expect(tipHtml).toContain("&lt;img src=x onerror=&quot;xss&quot;&gt;");
    expect(tipHtml).not.toContain("<img");

    const promptHtml = (graph as any).prompt.html()({
      data: {
        type: '<svg onload="xss">',
      },
    });
    expect(promptHtml).toContain("&lt;svg onload=&quot;xss&quot;&gt;");
    expect(promptHtml).not.toContain("<svg");

    const payload = "<image href=x onerror=xss=1>";
    const span: any = {
      label: payload,
      endpointName: payload,
      serviceCode: "svc-a",
      type: "Entry",
      startTime: 100,
      endTime: 150,
      dur: 50,
      isError: false,
      children: [],
    };
    graph.init({
      data: span,
      row: [span],
      fixSpansSize: 0,
    });
    graph.draw(vi.fn());

    const nodeText = container.querySelector("text.node-text");
    expect(nodeText).not.toBeNull();
    expect(nodeText?.textContent).toBe(payload);
    expect(nodeText?.querySelector("image")).toBeNull();
  });

  it("escapes span labels in TraceMap tooltips", () => {
    const tree = new TraceMap({ el: container, handleSelectSpan: vi.fn() });
    const tipHtml = (tree as any).tip.html()({
      data: {
        label: '<img src=x onerror="xss">',
        dur: 5,
        startTime: 10,
        endTime: 20,
      },
    });
    expect(tipHtml).toContain("&lt;img src=x onerror=&quot;xss&quot;&gt;");
    expect(tipHtml).not.toContain("<img");
  });
});
