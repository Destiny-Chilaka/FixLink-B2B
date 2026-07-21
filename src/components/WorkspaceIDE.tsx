import React, { useState, useEffect } from "react";
import {
  Folder,
  FolderOpen,
  FileText,
  ChevronDown,
  ChevronRight,
  Save,
  Download,
  Code,
  FileDown,
  Info,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Sparkles,
  BookOpen,
  Eye,
  FileSpreadsheet,
  ArrowRight,
  ExternalLink
} from "lucide-react";

interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  size?: number;
  children?: FileNode[];
}

interface WorkspaceIDEProps {
  onClose: () => void;
}

export default function WorkspaceIDE({ onClose }: WorkspaceIDEProps) {
  const [fileTree, setFileTree] = useState<FileNode[]>([]);
  const [loadingTree, setLoadingTree] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    "latex": true,
    "latex/sections": true,
    "src": false,
  });

  const [activeFile, setActiveFile] = useState<string>("latex/sections/02_related_works.tex");
  const [activeContent, setActiveContent] = useState<string>("");
  const [loadingFile, setLoadingFile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  // LaTeX quick access list
  const latexFiles = [
    { name: "main.tex", path: "latex/main.tex", label: "Main Thesis Document" },
    { name: "references.bib", path: "latex/references.bib", label: "References & Citations" },
    { name: "01_introduction.tex", path: "latex/sections/01_introduction.tex", label: "Chapter 1: Introduction" },
    { name: "02_related_works.tex", path: "latex/sections/02_related_works.tex", label: "Chapter 2: Related Works & Mapping" },
    { name: "03_methodology.tex", path: "latex/sections/03_methodology.tex", label: "Chapter 3: Methodology" },
    { name: "04_result_discussion.tex", path: "latex/sections/04_result_discussion.tex", label: "Chapter 4: Results & Discussion" },
    { name: "05_conclusion_future.tex", path: "latex/sections/05_conclusion_future.tex", label: "Chapter 5: Conclusion & Future" }
  ];

  // Fetch file tree
  const fetchFileTree = async () => {
    setLoadingTree(true);
    try {
      const res = await fetch("/api/workspace/files");
      if (res.ok) {
        const data = await res.json();
        setFileTree(data);
      } else {
        setErrorMessage("Failed to load workspace file structure.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to load files.");
    } finally {
      setLoadingTree(false);
    }
  };

  // Load selected file
  const loadFile = async (filePath: string) => {
    setLoadingFile(true);
    setSaveStatus("idle");
    setErrorMessage("");
    try {
      const res = await fetch(`/api/workspace/read?path=${encodeURIComponent(filePath)}`);
      if (res.ok) {
        const data = await res.json();
        setActiveFile(filePath);
        setActiveContent(data.content);
      } else {
        const errData = await res.json();
        setErrorMessage(errData.error || "Failed to read file.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Error reading file.");
    } finally {
      setLoadingFile(false);
    }
  };

  // Save selected file
  const saveFile = async () => {
    if (!activeFile) return;
    setIsSaving(true);
    setSaveStatus("saving");
    try {
      const res = await fetch("/api/workspace/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: activeFile,
          content: activeContent
        })
      });
      if (res.ok) {
        setSaveStatus("success");
        setTimeout(() => setSaveStatus("idle"), 3000);
      } else {
        const errData = await res.json();
        setSaveStatus("error");
        setErrorMessage(errData.error || "Failed to write file.");
      }
    } catch (err: any) {
      setSaveStatus("error");
      setErrorMessage(err.message || "Error writing file to disk.");
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle folder expansion
  const toggleFolder = (path: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [path]: !prev[path]
    }));
  };

  // Trigger file download
  const downloadFile = (path: string) => {
    window.open(`/api/workspace/download?path=${encodeURIComponent(path)}`, "_blank");
  };

  // Fetch tree and load initial file on mount
  useEffect(() => {
    fetchFileTree();
    loadFile(activeFile);
  }, []);

  // Recursive component for file explorer node
  const renderNode = (node: FileNode) => {
    const isExpanded = expandedFolders[node.path];
    const hasChildren = node.type === "directory" && node.children && node.children.length > 0;

    if (node.type === "directory") {
      return (
        <div key={node.path} className="select-none text-xs">
          <div
            onClick={() => toggleFolder(node.path)}
            className="flex items-center gap-1 py-1 px-1.5 hover:bg-stone-100 rounded cursor-pointer font-medium text-stone-700 transition"
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            )}
            {isExpanded ? (
              <FolderOpen className="w-4 h-4 text-[#C2410C] shrink-0" />
            ) : (
              <Folder className="w-4 h-4 text-[#C2410C] shrink-0" />
            )}
            <span className="truncate">{node.name}</span>
          </div>

          {isExpanded && hasChildren && (
            <div className="pl-4 border-l border-stone-200/60 ml-2.5 mt-0.5 space-y-0.5">
              {node.children!.map((child) => renderNode(child))}
            </div>
          )}
        </div>
      );
    } else {
      const isSelected = activeFile === node.path;
      const isLatex = node.name.endsWith(".tex") || node.name.endsWith(".bib");
      return (
        <div
          key={node.path}
          onClick={() => loadFile(node.path)}
          className={`group flex items-center justify-between gap-1 py-1.5 px-2 rounded cursor-pointer transition text-xs ${
            isSelected
              ? "bg-[#FFECE2] text-[#C2410C] font-semibold"
              : "hover:bg-stone-100 text-stone-600"
          }`}
        >
          <div className="flex items-center gap-1.5 truncate">
            <FileText className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#C2410C]" : isLatex ? "text-amber-600" : "text-stone-400"}`} />
            <span className="truncate">{node.name}</span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              downloadFile(node.path);
            }}
            className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-stone-200 text-stone-500 rounded transition"
            title="Download file attachment"
          >
            <Download className="w-3 h-3" />
          </button>
        </div>
      );
    }
  };

  return (
    <div className="bg-white border border-[#E7E5E4] rounded-2xl shadow-sm flex flex-col h-[calc(100vh-140px)] min-h-[600px] overflow-hidden">
      
      {/* Top Banner Control Bar */}
      <div className="bg-stone-900 text-white px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-stone-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-[#C2410C] text-white text-[9px] font-mono rounded font-bold uppercase tracking-wider">
              Supervisors Portal
            </span>
            <h2 className="text-md font-display font-bold flex items-center gap-1.5 text-white">
              <Code className="w-4 h-4 text-orange-400" /> Web-Based IDE & Academic Workspace
            </h2>
          </div>
          <p className="text-xs text-stone-400">
            Read, edit, and export LaTeX thesis modules, thesis diagrams, and system configurations directly on the running host.
          </p>
        </div>
        
        <button
          onClick={onClose}
          className="px-3.5 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold rounded-lg border border-stone-700 transition cursor-pointer"
        >
          Back to FixLink App
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Pane: File Tree Explorer */}
        <div className="w-64 border-r border-stone-200 bg-stone-50/50 flex flex-col shrink-0 overflow-y-auto p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-200 pb-2">
            <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono">Workspace Files</span>
            <button
              onClick={fetchFileTree}
              className="p-1 hover:bg-stone-200 rounded text-stone-500 transition"
              title="Refresh Workspace"
            >
              <RefreshCw className={`w-3 h-3 ${loadingTree ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="space-y-1">
            {loadingTree && fileTree.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400">Loading files...</div>
            ) : (
              fileTree.map((node) => renderNode(node))
            )}
          </div>

          {/* Quick-Access LaTeX list */}
          <div className="pt-4 border-t border-stone-200 space-y-3">
            <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider font-mono block">LaTeX Quick-Access</span>
            <div className="space-y-1.5">
              {latexFiles.map((f) => {
                const isActive = activeFile === f.path;
                return (
                  <button
                    key={f.path}
                    onClick={() => loadFile(f.path)}
                    className={`w-full text-left p-1.5 rounded text-[11px] block transition truncate ${
                      isActive
                        ? "bg-stone-200 text-stone-950 font-semibold"
                        : "hover:bg-stone-100 text-stone-600"
                    }`}
                  >
                    <span className="text-orange-600 font-bold mr-1">■</span>
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Middle Pane: Editor Area */}
        <div className="flex-1 flex flex-col bg-stone-50 overflow-hidden border-r border-stone-200">
          
          {/* Editor Header Tab */}
          <div className="bg-white border-b border-stone-200 px-4 py-2.5 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-2 truncate">
              <span className="px-1.5 py-0.5 bg-stone-100 text-stone-600 font-mono text-[10px] rounded border border-stone-200">
                {activeFile ? activeFile.split(".").pop()?.toUpperCase() : "TXT"}
              </span>
              <span className="font-mono text-xs text-stone-700 font-semibold truncate">
                {activeFile || "Select a file to edit"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {saveStatus === "saving" && (
                <span className="text-[10px] text-stone-500 flex items-center gap-1 font-semibold">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Saving changes...
                </span>
              )}
              {saveStatus === "success" && (
                <span className="text-[10px] text-green-600 flex items-center gap-1 font-semibold bg-green-50 px-2 py-0.5 rounded border border-green-200">
                  <CheckCircle className="w-3 h-3" /> Saved successfully to disk
                </span>
              )}
              {saveStatus === "error" && (
                <span className="text-[10px] text-red-600 flex items-center gap-1 font-semibold bg-red-50 px-2 py-0.5 rounded border border-red-200">
                  <AlertCircle className="w-3 h-3" /> Error saving
                </span>
              )}

              {activeFile && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => downloadFile(activeFile)}
                    className="p-1.5 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-lg transition text-xs flex items-center gap-1 cursor-pointer"
                    title="Download individual file"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Download</span>
                  </button>
                  <button
                    onClick={saveFile}
                    disabled={isSaving || loadingFile}
                    className="px-3 py-1.5 bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold rounded-lg flex items-center gap-1 transition cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save File</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Editor Body */}
          <div className="flex-1 relative flex overflow-hidden bg-white">
            {loadingFile ? (
              <div className="absolute inset-0 bg-white/75 z-10 flex flex-col justify-center items-center">
                <RefreshCw className="w-8 h-8 text-[#C2410C] animate-spin" />
                <span className="text-xs text-stone-500 mt-2 font-medium">Loading file from container...</span>
              </div>
            ) : null}

            {activeFile ? (
              <div className="flex-1 flex font-mono text-xs leading-relaxed overflow-hidden">
                {/* Editor Line Numbers gutter simulation */}
                <div className="w-10 bg-stone-50 border-r border-stone-200 text-stone-400 select-none text-right pr-2 py-4 space-y-0.5 select-none hidden sm:block">
                  {Array.from({ length: Math.max(1, activeContent.split("\n").length) }).map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                {/* Code input */}
                <textarea
                  value={activeContent}
                  onChange={(e) => setActiveContent(e.target.value)}
                  className="flex-1 p-4 focus:outline-none resize-none overflow-y-auto whitespace-pre font-mono text-stone-800 bg-white"
                  spellCheck={false}
                  placeholder="Code edits go here..."
                />
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center items-center text-center p-8 text-stone-400">
                <FileText className="w-12 h-12 text-stone-200 mb-2" />
                <p className="text-xs font-medium">Select a file from the workspace explorer to read or edit its contents.</p>
              </div>
            )}
          </div>

          {/* Error display */}
          {errorMessage && (
            <div className="bg-red-50 border-t border-red-200 text-red-700 text-xs p-3 flex items-center gap-2 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <p className="truncate font-semibold">{errorMessage}</p>
            </div>
          )}
        </div>

        {/* Right Pane: Academic Guide, LaTeX Compilation & Diagram Showcase */}
        <div className="w-96 shrink-0 bg-white overflow-y-auto p-5 space-y-6">
          
          {/* Overleaf Import Instructions */}
          <div className="bg-amber-50 border border-amber-200/60 p-4 rounded-xl space-y-3">
            <h3 className="font-display font-bold text-stone-900 text-xs flex items-center gap-1.5 uppercase tracking-wide">
              <Sparkles className="w-4 h-4 text-amber-600 fill-amber-100" /> Overleaf Export instructions
            </h3>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Your supervisors can easily compile and view this highly professional B2B Facility Maintenance Thesis by loading it into Overleaf or compile locally using standard TeX compilers.
            </p>
            <ol className="text-[11px] text-stone-600 list-decimal pl-4 space-y-1 font-medium">
              <li>Click on the <strong>Download</strong> button for any LaTeX files in the workspace list, or download the full thesis files.</li>
              <li>Go to <a href="https://www.overleaf.com" target="_blank" rel="noopener noreferrer" className="text-[#C2410C] font-semibold underline hover:text-[#9A3412] inline-flex items-center gap-0.5">Overleaf <ExternalLink className="w-2.5 h-2.5" /></a> and select <strong>New Project</strong> &gt; <strong>Upload Project</strong>.</li>
              <li>Upload the LaTeX files alongside the <code>marketplace_comparison_diagram.jpg</code> diagram.</li>
              <li>Press <strong>Recompile</strong> inside Overleaf. It will build perfectly!</li>
            </ol>
          </div>

          {/* LaTeX Files Exporter Drawer */}
          <div className="border border-stone-200 rounded-xl p-4 space-y-3 bg-stone-50/50">
            <h3 className="font-display font-bold text-stone-900 text-xs uppercase tracking-wide flex items-center gap-1.5">
              <FileDown className="w-4 h-4 text-stone-500" /> Export Individual LaTeX Files
            </h3>
            <p className="text-[11px] text-stone-500">
              Download individual manuscript files directly to your device with a single click:
            </p>
            <div className="grid grid-cols-1 gap-1.5 pt-1">
              {latexFiles.map((f) => (
                <button
                  key={f.path}
                  onClick={() => downloadFile(f.path)}
                  className="w-full text-left p-2 bg-white hover:bg-stone-100 border border-stone-200 rounded-lg text-xs font-semibold text-stone-700 flex justify-between items-center transition cursor-pointer"
                >
                  <span className="truncate max-w-[200px]">{f.name}</span>
                  <Download className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Visual Diagram Preview */}
          <div className="border border-stone-200 rounded-xl p-4 space-y-3">
            <h3 className="font-display font-bold text-stone-900 text-xs uppercase tracking-wide flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-stone-500" /> High-Res Thesis Diagram
            </h3>
            <p className="text-[11px] text-stone-500">
              This academic diagram compares directory sites vs. FixLink B2B multi-tiered trust framework. It is automatically embedded in <code>02_related_works.tex</code>.
            </p>
            
            <div className="relative border border-stone-200 rounded-lg overflow-hidden group">
              <img
                src="/api/workspace/download?path=latex/marketplace_comparison_diagram.jpg"
                alt="Marketplace Comparison Diagram"
                className="w-full h-auto object-cover max-h-48 group-hover:scale-[1.03] transition duration-300"
              />
              <div className="absolute inset-0 bg-stone-950/40 opacity-0 group-hover:opacity-100 transition duration-200 flex items-center justify-center">
                <button
                  onClick={() => downloadFile("latex/marketplace_comparison_diagram.jpg")}
                  className="bg-white hover:bg-stone-100 text-stone-900 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition shadow-md"
                >
                  <Download className="w-3.5 h-3.5" /> Download Image
                </button>
              </div>
            </div>
            <div className="text-[10px] font-medium text-stone-500 text-center italic">
              Figure 2: Visual Service Taxonomy Mapping: Directory Sites vs. FixLink Trust Architecture
            </div>
          </div>

          {/* Academic References Note */}
          <div className="bg-stone-50 border border-stone-200 p-4 rounded-xl space-y-2">
            <h4 className="font-bold text-xs text-stone-700 flex items-center gap-1">
              <BookOpen className="w-4 h-4 text-stone-500" /> References Summary
            </h4>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              We have compiled a database of <strong>16 academic references</strong> in <code>references.bib</code>, which cover asymmetric trust deficits, B2B marketplaces, regional scaling in West Africa, and structural verification filters.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
