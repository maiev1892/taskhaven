"use client";

import { useCallback, useEffect, useState } from "react";
import { relaunch } from "@tauri-apps/plugin-process";
import { check, type Update } from "@tauri-apps/plugin-updater";

type UpdateStatus = "idle" | "checking" | "available" | "downloading" | "ready" | "error";

const isTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export function UpdateManager() {
  const [desktop, setDesktop] = useState(false);
  const [status, setStatus] = useState<UpdateStatus>("idle");
  const [update, setUpdate] = useState<Update | null>(null);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("Check for updates");

  const checkForUpdate = useCallback(async (manual = false) => {
    if (!isTauri()) return;
    setStatus("checking");
    setMessage("Checking for updates...");
    try {
      const available = await check({ timeout: 30_000 });
      if (available) {
        setUpdate(available);
        setStatus("available");
        setMessage(`Version ${available.version} is available`);
      } else {
        setStatus("idle");
        setMessage(manual ? "TaskHaven is up to date" : "Check for updates");
      }
    } catch {
      setStatus(manual ? "error" : "idle");
      setMessage(manual ? "Could not check for updates" : "Check for updates");
    }
  }, []);

  useEffect(() => {
    const detectTimer = window.setTimeout(() => {
      const runningInTauri = isTauri();
      setDesktop(runningInTauri);
      if (runningInTauri) void checkForUpdate(false);
    }, 1_500);
    return () => window.clearTimeout(detectTimer);
  }, [checkForUpdate]);

  const installUpdate = async () => {
    if (!update) return;
    setStatus("downloading");
    setMessage("Downloading update...");
    let downloaded = 0;
    let total = 0;
    try {
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") total = event.data.contentLength ?? 0;
        if (event.event === "Progress") {
          downloaded += event.data.chunkLength;
          if (total) setProgress(Math.min(100, Math.round((downloaded / total) * 100)));
        }
        if (event.event === "Finished") {
          setProgress(100);
          setStatus("ready");
          setMessage("Restarting TaskHaven...");
        }
      });
      await relaunch();
    } catch {
      setStatus("error");
      setMessage("Update failed. Please try again.");
    }
  };

  if (!desktop) return null;

  return (
    <div className="update-manager">
      <button className="update-check" type="button" disabled={status === "checking" || status === "downloading"} onClick={() => void checkForUpdate(true)}>
        {message}
      </button>
      {(status === "available" || status === "downloading" || status === "ready" || status === "error") && (
        <div className="update-card" role="status" aria-live="polite">
          <div>
            <strong>{status === "available" ? `TaskHaven ${update?.version}` : message}</strong>
            {status === "available" && <p>{update?.body || "A new TaskHaven update is ready."}</p>}
            {status === "downloading" && <div className="update-progress"><span style={{ width: `${progress}%` }} /></div>}
          </div>
          {status === "available" && <button type="button" className="primary" onClick={() => void installUpdate()}>Update now</button>}
          {status === "error" && <button type="button" className="secondary" onClick={() => void checkForUpdate(true)}>Try again</button>}
        </div>
      )}
    </div>
  );
}
