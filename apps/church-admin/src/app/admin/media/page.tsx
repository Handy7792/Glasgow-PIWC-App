"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Copy,
  Trash2,
  Upload,
  Eye,
  Image as ImageIcon,
  ImageOff,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  X,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiFetch } from "@/lib/api";

type MediaItem = {
  _id: string;
  url: string;
  type: string;
  filename: string;
  size?: number;
  mimetype?: string;
  createdAt?: string;
  uploadedBy?: {
    name?: string;
    email?: string;
  };
};

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1", "") || "http://localhost:5000";

const getMediaUrl = (url: string) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${BACKEND_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

function formatBytes(bytes?: number, decimals = 1) {
  if (!bytes || bytes <= 0) return "";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function getPaginationRange(current: number, total: number) {
  const delta = 1;
  const range: (number | string)[] = [];
  const rangeWithDots: (number | string)[] = [];
  let l: number | undefined;

  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
      range.push(i);
    }
  }

  for (const i of range) {
    if (l !== undefined) {
      if ((i as number) - l === 2) {
        rangeWithDots.push(l + 1);
      } else if ((i as number) - l !== 1) {
        rangeWithDots.push("...");
      }
    }
    rangeWithDots.push(i);
    l = i as number;
  }

  return rangeWithDots;
}

function LazyMediaCard({
  item,
  onCopy,
  onDelete,
  onPreview,
}: {
  item: MediaItem;
  onCopy: (url: string) => void;
  onDelete: (id: string) => void;
  onPreview: (item: MediaItem) => void;
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  return (
    <div className="group relative rounded-xl border bg-card overflow-hidden shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-200 flex flex-col">
      <div
        className="relative aspect-square w-full overflow-hidden bg-muted/30 cursor-pointer"
        onClick={() => onPreview(item)}
      >
        {/* Shimmer / Skeleton Loader while image is downloading */}
        {!isLoaded && !hasError && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted/60 animate-pulse">
            <ImageIcon className="h-8 w-8 text-muted-foreground/30 animate-pulse" />
          </div>
        )}

        {hasError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center text-muted-foreground bg-muted/50">
            <ImageOff className="h-8 w-8 mb-1 text-muted-foreground/60" />
            <span className="text-[11px] line-clamp-2">{item.filename}</span>
          </div>
        ) : (
          <img
            src={getMediaUrl(item.url)}
            alt={item.filename}
            loading="lazy"
            decoding="async"
            onLoad={() => setIsLoaded(true)}
            onError={() => {
              setIsLoaded(true);
              setHasError(true);
            }}
            className={`w-full h-full object-cover transition-all duration-300 group-hover:scale-105 ${
              isLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
        )}

        {/* Hover Action Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
          <Button
            size="icon"
            variant="secondary"
            className="h-8 w-8 rounded-full shadow"
            onClick={(e) => {
              e.stopPropagation();
              onPreview(item);
            }}
            title="Preview"
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="h-8 w-8 rounded-full shadow"
            onClick={(e) => {
              e.stopPropagation();
              onCopy(item.url);
            }}
            title="Copy URL"
          >
            <Copy className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="destructive"
            className="h-8 w-8 rounded-full shadow"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item._id);
            }}
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Card Info Footer */}
      <div className="p-2.5 bg-card border-t flex items-center justify-between gap-2 text-xs">
        <span
          className="font-medium truncate text-foreground/90 hover:text-foreground"
          title={item.filename}
        >
          {item.filename}
        </span>
        {item.size ? (
          <span className="text-[10px] text-muted-foreground shrink-0 font-mono">
            {formatBytes(item.size)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default function MediaPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState("image");
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);

  // Pagination & Filtering state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(18);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!authLoading && user && user.role !== "SUPER_ADMIN") {
      toast.error("Access denied: Media Library is restricted to Platform Super Administrators.");
      router.replace("/church/dashboard");
    }
  }, [user, authLoading, router]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchMedia = useCallback(
    async (type: string, currentPage: number, currentLimit: number, search: string) => {
      setIsLoading(true);
      try {
        let url = `/media?type=${type}&page=${currentPage}&limit=${currentLimit}`;
        if (search) {
          url += `&searchTerm=${encodeURIComponent(search)}`;
        }
        const res = await apiFetch(url);
        if (res?.data) {
          setMedia(res.data);
          if (res.meta) {
            setTotalPages(res.meta.totalPage || 1);
            setTotalItems(res.meta.total || 0);
          } else {
            setTotalPages(1);
            setTotalItems(res.data.length);
          }
        }
      } catch (err: any) {
        toast.error(err.message || "Failed to load media");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchMedia(activeTab, page, limit, searchTerm);
  }, [activeTab, page, limit, searchTerm, fetchMedia]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", activeTab);

    try {
      await apiFetch("/media/upload", {
        method: "POST",
        body: formData,
        headers: {}, // Do not set Content-Type for FormData
      });
      toast.success("File uploaded successfully");
      setIsUploadOpen(false);
      setPage(1);
      fetchMedia(activeTab, 1, limit, searchTerm);
    } catch (err: any) {
      toast.error(err.message || "Failed to upload file");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this media item?")) return;
    try {
      await apiFetch(`/media/${id}`, { method: "DELETE" });
      toast.success("Media deleted successfully");
      // If we're on a page > 1 and this was the only item on it, move back one page
      if (media.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        fetchMedia(activeTab, page, limit, searchTerm);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete media");
    }
  };

  const handleCopyLink = (url: string) => {
    navigator.clipboard.writeText(getMediaUrl(url));
    toast.success("Link copied to clipboard!");
  };

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8 pt-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Media Management</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Browse, search, upload, and organize your media assets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchMedia(activeTab, page, limit, searchTerm)}
            disabled={isLoading}
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 mr-1.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button onClick={() => setIsUploadOpen(true)}>
            <Upload className="mr-2 h-4 w-4" /> Upload File
          </Button>
        </div>
      </div>

      {/* Tabs & Search Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={activeTab}
          onValueChange={(val) => {
            setActiveTab(val);
            setPage(1);
          }}
          className="w-full sm:w-auto"
        >
          <TabsList>
            <TabsTrigger value="image" className="gap-1.5">
              <ImageIcon className="h-4 w-4" />
              Images
              {totalItems > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-muted font-mono font-medium">
                  {totalItems}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Search Bar */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search by filename..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9 pr-8 h-9 text-sm"
          />
          {searchInput && (
            <button
              onClick={() => setSearchInput("")}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Media Grid / Lazy Loader UX */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: limit }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border bg-card overflow-hidden flex flex-col shadow-sm"
            >
              <Skeleton className="aspect-square w-full rounded-none" />
              <div className="p-2.5 border-t flex justify-between items-center gap-2">
                <Skeleton className="h-3 w-3/4 rounded" />
                <Skeleton className="h-3 w-8 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : media.length === 0 ? (
        <div className="flex flex-col h-64 items-center justify-center rounded-xl border border-dashed text-muted-foreground gap-3">
          <ImageIcon className="h-10 w-10 text-muted-foreground/40" />
          <div className="text-center">
            <p className="font-medium text-foreground">No media files found</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {searchTerm
                ? `No files matching "${searchTerm}"`
                : "Upload images to get started"}
            </p>
          </div>
          {searchTerm ? (
            <Button variant="outline" size="sm" onClick={() => setSearchInput("")}>
              Clear search
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setIsUploadOpen(true)}>
              <Upload className="mr-1.5 h-3.5 w-3.5" /> Upload Image
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {media.map((item) => (
            <LazyMediaCard
              key={item._id}
              item={item}
              onCopy={handleCopyLink}
              onDelete={handleDelete}
              onPreview={setPreviewItem}
            />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium text-foreground">
              {totalItems === 0 ? 0 : (page - 1) * limit + 1}
            </span>{" "}
            to{" "}
            <span className="font-medium text-foreground">
              {Math.min(page * limit, totalItems)}
            </span>{" "}
            of <span className="font-medium text-foreground">{totalItems}</span> items
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 mr-2">
              <span className="text-xs text-muted-foreground">Per page:</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="h-8 rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value={12}>12</option>
                <option value={18}>18</option>
                <option value={24}>24</option>
                <option value={36}>36</option>
                <option value={48}>48</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage(1)}
                disabled={page === 1 || isLoading}
                title="First Page"
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || isLoading}
                title="Previous Page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              <div className="flex items-center gap-1 mx-1">
                {getPaginationRange(page, totalPages).map((p, idx) =>
                  typeof p === "number" ? (
                    <Button
                      key={idx}
                      variant={p === page ? "default" : "outline"}
                      size="sm"
                      className="h-8 min-w-[32px] px-2 text-xs"
                      onClick={() => setPage(p)}
                      disabled={isLoading}
                    >
                      {p}
                    </Button>
                  ) : (
                    <span
                      key={idx}
                      className="px-1 text-xs text-muted-foreground select-none"
                    >
                      {p}
                    </span>
                  )
                )}
              </div>

              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages || isLoading}
                title="Next Page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage(totalPages)}
                disabled={page === totalPages || isLoading}
                title="Last Page"
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Upload Image</DialogTitle>
            <DialogDescription>
              Select an image file to upload. It will be stored securely and optimized for web display.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl mt-4 bg-muted/20 hover:bg-muted/30 transition-colors">
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleFileChange}
            />
            <ImageIcon className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-xs text-muted-foreground mb-4 text-center">
              PNG, JPG, WEBP, or GIF up to 10MB
            </p>
            <Button onClick={handleUploadClick} disabled={isUploading}>
              <Upload className="mr-2 h-4 w-4" />
              {isUploading ? "Uploading..." : "Choose Image File"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={!!previewItem} onOpenChange={(open) => !open && setPreviewItem(null)}>
        <DialogContent className="sm:max-w-[650px] p-0 overflow-hidden">
          {previewItem && (
            <div>
              <div className="relative aspect-video max-h-[420px] bg-black/95 flex items-center justify-center overflow-hidden">
                <img
                  src={getMediaUrl(previewItem.url)}
                  alt={previewItem.filename}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3
                      className="font-semibold text-base truncate"
                      title={previewItem.filename}
                    >
                      {previewItem.filename}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                      {previewItem.size ? (
                        <span>{formatBytes(previewItem.size)}</span>
                      ) : null}
                      {previewItem.mimetype && <span>• {previewItem.mimetype}</span>}
                      {previewItem.createdAt && (
                        <span>
                          • {new Date(previewItem.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyLink(previewItem.url)}
                    >
                      <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy URL
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={getMediaUrl(previewItem.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Open
                      </a>
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        handleDelete(previewItem._id);
                        setPreviewItem(null);
                      }}
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
                    </Button>
                  </div>
                </div>

                <div className="bg-muted/50 rounded-md p-2.5 flex items-center justify-between text-xs font-mono break-all text-muted-foreground border">
                  <span className="truncate mr-2">{getMediaUrl(previewItem.url)}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    onClick={() => handleCopyLink(previewItem.url)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}