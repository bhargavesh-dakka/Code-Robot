import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Lab } from "@/lib/types";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  completeSandbox: vi.fn(),
  getSandboxSolution: vi.fn(),
  answerLabStep: vi.fn(),
}));
vi.mock("@/lib/sandbox", () => ({ runSandbox: vi.fn() }));
vi.mock("@/lib/python-sandbox", () => ({ runPython: vi.fn(), warmPython: vi.fn() }));

import * as api from "@/lib/api";
import { LabView } from "@/components/LabView";
import * as pythonLib from "@/lib/python-sandbox";
import * as sandboxLib from "@/lib/sandbox";

const lab: Lab = {
  id: "double-lab",
  title: "Double it",
  concept_id: "tokenization",
  intro_md: "Warm up with a **tiny** function.",
  real_mode: null,
  completed_step_ids: [],
  steps: [],
  sandbox_completed: false,
  sandbox: {
    language: "javascript",
    task_md: "Write `double(n)`.",
    starter_code: "function double(n) {\n  // TODO\n}",
    tests: [
      { name: "doubles 2", expr: "double(2)", expected: 4 },
      { name: "doubles 0", expr: "double(0)", expected: 0 },
    ],
    hints: ["Think about multiplication.", "Use `n * 2`."],
    guide: [{ title: "Background", body_md: "A function takes input and **returns** output." }],
  },
};

const pass = { logs: [], results: [{ name: "doubles 2", passed: true }, { name: "doubles 0", passed: true }], error: null, timedOut: false };

beforeEach(() => {
  vi.resetAllMocks();
});

describe("sandbox lab layout", () => {
  it("puts the guide on the left and the sandbox on the right", () => {
    render(<LabView lab={lab} />);
    const guide = screen.getByRole("region", { name: "Guide" });
    const area = screen.getByRole("region", { name: "Sandbox area" });
    expect(within(guide).getByText("Background")).toBeInTheDocument();
    expect(within(guide).getByText("tiny")).toBeInTheDocument();
    expect(within(area).getByLabelText(/your code/i)).toHaveValue(lab.sandbox!.starter_code);
    expect(guide.compareDocumentPosition(area) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("does not look finished before the sandbox is solved", () => {
    render(<LabView lab={lab} />);
    expect(screen.queryByText(/lab complete/i)).not.toBeInTheDocument();
  });

  it("shows a finished sandbox-only lab as complete", () => {
    render(<LabView lab={{ ...lab, sandbox_completed: true }} />);
    expect(screen.getByText(/lab complete/i)).toBeInTheDocument();
    expect(screen.getByText(/you already solved this sandbox/i)).toBeInTheDocument();
  });
});

describe("hints", () => {
  it("reveals hints one at a time", async () => {
    const user = userEvent.setup();
    render(<LabView lab={lab} />);
    expect(screen.queryByTestId("hint-list")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show hint (2 left)" }));
    expect(within(screen.getByTestId("hint-list")).getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("Think about multiplication.")).toBeInTheDocument();
    expect(screen.queryByText("Use n * 2.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show hint (1 left)" }));
    expect(within(screen.getByTestId("hint-list")).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /show hint/i })).not.toBeInTheDocument();
  });
});

describe("running code", () => {
  it("Run shows the console output without checking tests", async () => {
    const user = userEvent.setup();
    vi.mocked(sandboxLib.runSandbox).mockResolvedValue({ logs: ["hello"], results: [], error: null, timedOut: false });
    render(<LabView lab={lab} />);

    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(await screen.findByLabelText("Console output")).toHaveTextContent("hello");
    expect(sandboxLib.runSandbox).toHaveBeenCalledWith(lab.sandbox!.starter_code, []);
    expect(api.completeSandbox).not.toHaveBeenCalled();
  });

  it("shows which tests failed and what the code returned", async () => {
    const user = userEvent.setup();
    vi.mocked(sandboxLib.runSandbox).mockResolvedValue({
      logs: [],
      results: [{ name: "doubles 2", passed: false, actual: 3 }, { name: "doubles 0", passed: true }],
      error: null,
      timedOut: false,
    });
    render(<LabView lab={lab} />);

    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(await screen.findByText("1 of 2 tests passed")).toBeInTheDocument();
    expect(screen.getByText("Got 3")).toBeInTheDocument();
    expect(sandboxLib.runSandbox).toHaveBeenCalledWith(lab.sandbox!.starter_code, lab.sandbox!.tests);
    expect(api.completeSandbox).not.toHaveBeenCalled();
    expect(screen.queryByTestId("sandbox-solved")).not.toBeInTheDocument();
  });

  it("shows a timeout or syntax error prominently", async () => {
    const user = userEvent.setup();
    vi.mocked(sandboxLib.runSandbox).mockResolvedValue({
      logs: [],
      results: [{ name: "doubles 2", passed: false, error: "stopped" }],
      error: "Stopped after 2s: your code may contain an endless loop.",
      timedOut: true,
    });
    render(<LabView lab={lab} />);
    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/endless loop/);
  });

  it("saves progress once when every test passes", async () => {
    const user = userEvent.setup();
    vi.mocked(sandboxLib.runSandbox).mockResolvedValue(pass);
    vi.mocked(api.completeSandbox).mockResolvedValue({ sandbox_completed: true, lab_completed: true });
    render(<LabView lab={lab} />);

    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(await screen.findByTestId("sandbox-solved")).toBeInTheDocument();
    await waitFor(() => expect(api.completeSandbox).toHaveBeenCalledWith("double-lab"));
    expect(await screen.findByText(/lab complete/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Check answer" }));
    await screen.findByTestId("sandbox-solved");
    expect(api.completeSandbox).toHaveBeenCalledTimes(1);
  });

  it("tells the learner when a passing solution could not be saved", async () => {
    const user = userEvent.setup();
    vi.mocked(sandboxLib.runSandbox).mockResolvedValue(pass);
    vi.mocked(api.completeSandbox).mockRejectedValue(new api.ApiError(500, "database down"));
    render(<LabView lab={lab} />);
    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(await screen.findByText("database down")).toBeInTheDocument();
    expect(screen.getByTestId("sandbox-solved")).toBeInTheDocument();
  });

  it("runs the learner's edited code, and Reset restores the starter", async () => {
    const user = userEvent.setup();
    vi.mocked(sandboxLib.runSandbox).mockResolvedValue({ logs: [], results: [], error: null, timedOut: false });
    render(<LabView lab={lab} />);
    const editor = screen.getByLabelText(/your code/i);
    await user.clear(editor);
    await user.type(editor, "console.log(1)");
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(sandboxLib.runSandbox).toHaveBeenCalledWith("console.log(1)", []);

    await user.click(screen.getByRole("button", { name: "Reset code" }));
    expect(editor).toHaveValue(lab.sandbox!.starter_code);
  });
});

describe("editor keyboard behaviour", () => {
  it("Tab inserts two spaces, and Esc then Tab leaves the editor instead of trapping focus", async () => {
    const user = userEvent.setup();
    render(<LabView lab={lab} />);
    const editor = screen.getByLabelText(/your code/i) as HTMLTextAreaElement;
    await user.clear(editor);
    await user.click(editor);
    await user.keyboard("{Tab}x");
    expect(editor.value).toBe("  x");

    await user.keyboard("{Escape}{Tab}");
    expect(editor).not.toHaveFocus();
    expect(editor.value).toBe("  x");
  });

  it("Ctrl+Enter checks the answer", async () => {
    const user = userEvent.setup();
    vi.mocked(sandboxLib.runSandbox).mockResolvedValue({ logs: [], results: [], error: null, timedOut: false });
    render(<LabView lab={lab} />);
    await user.click(screen.getByLabelText(/your code/i));
    await user.keyboard("{Control>}{Enter}{/Control}");
    await waitFor(() =>
      expect(sandboxLib.runSandbox).toHaveBeenCalledWith(lab.sandbox!.starter_code, lab.sandbox!.tests),
    );
  });
});

describe("solution", () => {
  it("is fetched only on request and can be copied into the editor", async () => {
    const user = userEvent.setup();
    vi.mocked(api.getSandboxSolution).mockResolvedValue({ solution_code: "function double(n) { return n * 2; }" });
    render(<LabView lab={lab} />);
    expect(api.getSandboxSolution).not.toHaveBeenCalled();
    expect(screen.queryByText(/reference solution/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /show the solution/i }));
    expect(await screen.findByLabelText("Reference solution")).toHaveTextContent("return n * 2");

    await user.click(screen.getByRole("button", { name: /copy into the editor/i }));
    expect(screen.getByLabelText(/your code/i)).toHaveValue("function double(n) { return n * 2; }");
  });

  it("reports a failure to load the solution", async () => {
    const user = userEvent.setup();
    vi.mocked(api.getSandboxSolution).mockRejectedValue(new api.ApiError(403, "prerequisites not completed"));
    render(<LabView lab={lab} />);
    await user.click(screen.getByRole("button", { name: /show the solution/i }));
    expect(await screen.findByText("prerequisites not completed")).toBeInTheDocument();
  });
});

describe("python sandbox", () => {
  const pythonLab: Lab = {
    ...lab,
    sandbox: { ...lab.sandbox!, language: "python", starter_code: "def double(n):\n    # TODO\n    pass" },
  };

  it("runs learner code through the Python runner, starts loading it early, and indents with four spaces", async () => {
    const user = userEvent.setup();
    vi.mocked(pythonLib.runPython).mockResolvedValue(pass);
    vi.mocked(api.completeSandbox).mockResolvedValue({ sandbox_completed: true, lab_completed: true });
    render(<LabView lab={pythonLab} />);
    expect(pythonLib.warmPython).toHaveBeenCalled();
    expect(screen.getByLabelText("Your code (Python)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(await screen.findByTestId("sandbox-solved")).toBeInTheDocument();
    expect(pythonLib.runPython).toHaveBeenCalledWith(
      pythonLab.sandbox!.starter_code,
      pythonLab.sandbox!.tests,
      expect.objectContaining({ onLoading: expect.any(Function) }),
    );
    expect(sandboxLib.runSandbox).not.toHaveBeenCalled();

    const editor = screen.getByLabelText(/your code/i) as HTMLTextAreaElement;
    await user.clear(editor);
    await user.click(editor);
    await user.keyboard("{Tab}x");
    expect(editor.value).toBe("    x");
  });

  it("does not start Python for a JavaScript lab", () => {
    render(<LabView lab={lab} />);
    expect(pythonLib.warmPython).not.toHaveBeenCalled();
  });
});
