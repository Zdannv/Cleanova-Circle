import { describe, expect, it } from "vitest";
import { checkUpload, uploadPath, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "../lib/upload-rules";

describe("checkUpload", () => {
  it("member boleh foto di folder members/*", () => {
    expect(checkUpload({ folder: "members/lemari", contentType: "image/jpeg", size: 300_000 }, false)).toEqual({ ok: true, ext: "jpg" });
  });
  it("member tidak boleh video atau folder admin", () => {
    expect(checkUpload({ folder: "members/galeri", contentType: "video/mp4", size: 1_000 }, false).ok).toBe(false);
    expect(checkUpload({ folder: "products", contentType: "image/jpeg", size: 1_000 }, false).ok).toBe(false);
  });
  it("admin boleh video di folder konten", () => {
    expect(checkUpload({ folder: "videos", contentType: "video/mp4", size: 10_000_000 }, true)).toEqual({ ok: true, ext: "mp4" });
  });
  it("menolak jenis berbahaya dan folder liar", () => {
    expect(checkUpload({ folder: "products", contentType: "image/svg+xml", size: 1_000 }, true).ok).toBe(false);
    expect(checkUpload({ folder: "products", contentType: "text/html", size: 1_000 }, true).ok).toBe(false);
    expect(checkUpload({ folder: "../etc", contentType: "image/jpeg", size: 1_000 }, true).ok).toBe(false);
  });
  it("batas ukuran", () => {
    expect(checkUpload({ folder: "products", contentType: "image/png", size: MAX_IMAGE_BYTES + 1 }, true).ok).toBe(false);
    expect(checkUpload({ folder: "videos", contentType: "video/mp4", size: MAX_VIDEO_BYTES + 1 }, true).ok).toBe(false);
    expect(checkUpload({ folder: "products", contentType: "image/png", size: 0 }, true).ok).toBe(false);
  });
});

describe("uploadPath", () => {
  it("dibuat server, tanpa karakter aneh", () => {
    expect(uploadPath("members/lemari", "jpg", "ab/../c-9", 1700000000000)).toBe("members/lemari/1700000000000-abc9.jpg");
  });
});
