import {
  Camera,
  Download,
  FileDown,
  FileUp,
  MessageSquareText,
  PenLine,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import {
  type KeyboardEvent,
  type MouseEvent,
  lazy,
  useEffect,
  useId,
  useRef,
  useState,
  Suspense,
} from "react";
import { AppFooter } from "./components/AppFooter";
import { ContactPage } from "./components/ContactPage";
import { AppHeader } from "./components/AppHeader";
import { EducationNotice } from "./components/EducationNotice";
import { ExportNoticeDialog } from "./components/ExportNoticeDialog";
import { MessengerEditor, type MessageDraft } from "../features/messenger/MessengerEditor";
import { MessengerPreview } from "../features/messenger/MessengerPreview";
import { MicroblogEditor } from "../features/microblog/MicroblogEditor";
import { MicroblogPreview } from "../features/microblog/MicroblogPreview";
import { PhotoPostEditor } from "../features/photo-post/PhotoPostEditor";
import { PhotoPostPreview } from "../features/photo-post/PhotoPostPreview";
import { TeacherInfoDialog } from "./components/TeacherInfoDialog";
import { LocaleProvider, useTranslation } from "../i18n";
import type {
  Locale,
  MessengerState,
  MicroblogState,
  ModuleType,
  PhotoPostState,
} from "../domain/types";
import { homeCopy, localeFromPath, localizedPath, resolvePublicPath } from "../seo/routes";
import {
  getDefaultMessenger,
  getDefaultMicroblog,
  getDefaultPhotoPost,
} from "../domain/types";
import { useProjectImages } from "./useProjectImages";
import { useProjectStorage } from "./useProjectStorage";
import { usePwaUpdate } from "./usePwaUpdate";
import { useSessionPersistence } from "./useSessionPersistence";
import { useExportController } from "./useExportController";
import { useEditorLock } from "./useEditorLock";
import { useEditorHistory } from "./useEditorHistory";
import { waitForImageUploads } from "../shared/lib/imageUploadWork";
import type { ExportFormat } from "../shared/lib/exportImage";

type MobileView = "editor" | "preview";

const exportFormats = [
  { id: "png", label: "PNG" },
  { id: "jpg", label: "JPG" },
  { id: "pdf", label: "PDF" },
] as const;

const ContentRoute = lazy(() =>
  import("./components/ContentRoute").then(({ ContentRoute }) => ({
    default: ContentRoute,
  })),
);
const VerificationPage = lazy(() =>
  import("../features/verification/VerificationPage").then(
    ({ VerificationPage }) => ({ default: VerificationPage }),
  ),
);

const orientationStorageKey = "social-media-creator-orientation-dismissed";

function readOrientationDismissed() {
  try {
    return window.localStorage.getItem(orientationStorageKey) === "true";
  } catch {
    return false;
  }
}

function AppContent() {
  const { locale, setLocale, t } = useTranslation();
  const initialPhotoPost = useRef(getDefaultPhotoPost(locale));
  const initialMessenger = useRef(getDefaultMessenger(locale));
  const initialMicroblog = useRef(getDefaultMicroblog(locale));
  const [activeModule, setActiveModule] = useState<ModuleType>("photoPost");
  const [photoPost, setPhotoPost] = useState(initialPhotoPost.current);
  const [messenger, setMessenger] = useState(initialMessenger.current);
  const [messageDraft, setMessageDraft] = useState<MessageDraft>({
    senderId: initialMessenger.current.profiles[0].id, text: "", timestamp: "10:00", seen: false,
  });
  const messageDraftRef = useRef(messageDraft);
  messageDraftRef.current = messageDraft;
  function resetMessageDraft() {
    setMessageDraft({ senderId: messenger.profiles[0].id, text: "", timestamp: "10:00", seen: false });
  }
  const [microblog, setMicroblog] = useState(initialMicroblog.current);
  const {
    photoImages,
    messengerImages,
    microblogImages,
    imageGeneration,
    clearModuleImages,
    replaceModuleImages,
    setPhotoImage,
    setPhotoMapImage,
    removePhotoImages,
    removePhotoPostImages,
    setMessengerImage,
    setMicroblogProfileImage,
    setMicroblogCommentImage,
    removeMicroblogImages,
    removeMicroblogPostImage,
  } = useProjectImages({ photoPost, messenger, microblog });
  const [mobileView, setMobileView] = useState<MobileView>("editor");
  const [imageError, setImageError] = useState<string | null>(null);
  const [teacherInfoOpen, setTeacherInfoOpen] = useState(false);
  const [orientationDismissed, setOrientationDismissed] = useState(
    readOrientationDismissed,
  );
  const previewRef = useRef<HTMLDivElement>(null);
  const configInputRef = useRef<HTMLInputElement>(null);
  // Filled in below once the save and export hooks exist.
  const beforeAppReload = useRef<() => Promise<void>>(async () => undefined);
  const {
    refreshApp,
    resetAppVersion,
    updateAvailable,
    reloadBlocked,
    preparingReload,
  } = usePwaUpdate({ beforeReload: () => beforeAppReload.current() });

  const {
    cancelPendingSessionRestore,
    clearSession,
    flushPendingSave,
    sessionSaveError,
  } =
    useSessionPersistence({
      locale,
      activeModule,
      setActiveModule,
      photoPost,
      messenger,
      microblog,
      setPhotoPost,
      setMessenger,
      setMicroblog,
      initialPhotoPost,
      initialMessenger,
      initialMicroblog,
      photoImages,
      messengerImages,
      microblogImages,
      replaceModuleImages,
    });

  const {
    projectOperation,
    configStatus,
    setConfigStatus,
    handleProjectDownload,
    handleProjectUpload,
    waitForProjectOperation,
  } = useProjectStorage({
    locale,
    setLocale,
    t,
    activeModule,
    setActiveModule,
    setMobileView,
    setImageError,
    isModuleChanged,
    photoPost,
    messenger,
    microblog,
    setPhotoPost,
    setMessenger: (data) => { setMessenger(data); resetMessageDraft(); },
    setMicroblog,
    initialPhotoPost,
    initialMessenger,
    initialMicroblog,
    photoImages,
    messengerImages,
    microblogImages,
    replaceModuleImages,
    clearModuleImages,
    cancelPendingSessionRestore,
  });

  const editorHistory = useEditorHistory({
    snapshot: { photoPost, messenger, microblog },
    onRestore: (snapshot) => {
      setPhotoPost(snapshot.photoPost);
      setMessenger(snapshot.messenger);
      setMicroblog(snapshot.microblog);
      resetMessageDraft();
    },
  });
  const photoPostRef = useRef(photoPost);
  const messengerRef = useRef(messenger);
  const microblogRef = useRef(microblog);
  photoPostRef.current = photoPost;
  messengerRef.current = messenger;
  microblogRef.current = microblog;

  function updatePhotoPost(
    next:
      | PhotoPostState
      | ((current: PhotoPostState) => PhotoPostState),
    options?: { force?: boolean },
  ) {
    const value =
      typeof next === "function" ? next(photoPostRef.current) : next;
    editorHistory.commit(
      {
        photoPost: value,
        messenger: messengerRef.current,
        microblog: microblogRef.current,
      },
      options,
    );
    setPhotoPost(value);
  }

  function updateMessenger(
    next:
      | MessengerState
      | ((current: MessengerState) => MessengerState),
    options?: { force?: boolean },
  ) {
    const value =
      typeof next === "function" ? next(messengerRef.current) : next;
    editorHistory.commit(
      {
        photoPost: photoPostRef.current,
        messenger: value,
        microblog: microblogRef.current,
      },
      options,
    );
    setMessenger(value);
  }

  function updateMicroblog(
    next:
      | MicroblogState
      | ((current: MicroblogState) => MicroblogState),
    options?: { force?: boolean },
  ) {
    const value =
      typeof next === "function" ? next(microblogRef.current) : next;
    editorHistory.commit(
      {
        photoPost: photoPostRef.current,
        messenger: messengerRef.current,
        microblog: value,
      },
      options,
    );
    setMicroblog(value);
  }

  const {
    exporting,
    exportError,
    setExportError,
    exportCompleted,
    exportFocusRef,
    pendingExport,
    exportConsentRequired,
    requestExport,
    confirmExport,
    cancelExport,
    waitForExport,
  } = useExportController({
    previewRef,
    activeModule,
    locale,
    t,
  });
  beforeAppReload.current = async () => {
    await waitForProjectOperation();
    await waitForImageUploads();
    await waitForExport();
    if (messageDraftRef.current.text.trim()) throw new Error("Add the message draft before updating");
    if (!(await flushPendingSave())) throw new Error("Session save failed");
  };
  const [updateError, setUpdateError] = useState(false);
  const moduleTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const exportTriggerRef = useRef<HTMLButtonElement>(null);
  const exportMenuId = useId();

  function exportMenuItems() {
    return Array.from(
      exportMenuRef.current?.querySelectorAll<HTMLButtonElement>(
        ".export-menu__item",
      ) ?? [],
    );
  }

  function chooseExport(format: ExportFormat) {
    const trigger = exportTriggerRef.current ?? undefined;
    setExportMenuOpen(false);
    requestExport(format, trigger);
  }

  function handleExportMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const items = exportMenuItems();
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1 + items.length) % items.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1].focus();
    } else if (event.key === "Tab") {
      setExportMenuOpen(false);
    }
  }

  function handleExportTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    setExportMenuOpen(true);
    requestAnimationFrame(() => {
      const items = exportMenuItems();
      if (items.length === 0) return;
      items[event.key === "ArrowDown" ? 0 : items.length - 1].focus();
    });
  }

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!exportMenuRef.current?.contains(event.target as Node))
        setExportMenuOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setExportMenuOpen(false);
      exportTriggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [exportMenuOpen]);
  const readPath = () => window.location.pathname.replace(/\/+$/, "") || "/";
  const [pathname, setPathname] = useState(readPath);
  const navigationTrigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const onPop = () => {
      const next = readPath();
      setPathname(next);
      const nextLocale = localeFromPath(next);
      if (nextLocale) setLocale(nextLocale);
      if (next === "/")
        requestAnimationFrame(() =>
          document.getElementById("workspace")?.focus(),
        );
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [setLocale]);

  function changeLocale(nextLocale: Locale) {
    const currentPage = resolvePublicPath(pathname);
    if (currentPage) {
      const next = localizedPath(currentPage.page.legacy, nextLocale);
      if (next !== pathname) {
        window.history.pushState(null, "", next);
        setPathname(next);
      }
    }
    setLocale(nextLocale);
  }

  function navigateInternal(event: MouseEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link = (event.target as Element).closest<HTMLAnchorElement>(
      "a[href]",
    );
    if (!link || link.target || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    if (url.origin !== window.location.origin || url.hash) return;
    url.pathname = localizedPath(url.pathname, locale);
    event.preventDefault();
    const next = url.pathname.replace(/\/+$/, "") || "/";
    if (next !== "/") navigationTrigger.current =
      link.closest("[data-app-menu]")?.querySelector("summary") ?? link;
    else if (link.classList.contains("brand")) navigationTrigger.current = null;
    if (url.href !== window.location.href)
      window.history.pushState(null, "", url);
    setPathname(next);
    const nextLocale = localeFromPath(next);
    if (nextLocale && nextLocale !== locale) setLocale(nextLocale);
    setTeacherInfoOpen(false);
    if (pendingExport !== null) cancelExport();
    if (next === "/")
      requestAnimationFrame(() => {
        const trigger = navigationTrigger.current;
        if (trigger?.isConnected) trigger.focus();
        else document.getElementById("workspace")?.focus();
      });
  }
  useEffect(() => {
    if (pathname === "/") {
      document.title = homeCopy[locale].title;
      document.querySelector('meta[name="description"]')?.setAttribute("content", homeCopy[locale].introduction);
      document.querySelector('meta[property="og:title"]')?.setAttribute("content", homeCopy[locale].title);
      document.querySelector('meta[property="og:description"]')?.setAttribute("content", homeCopy[locale].introduction);
      document.querySelector('meta[property="og:url"]')?.setAttribute("content", "https://smc.haak3.de/");
      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.createElement("link");
      canonical.rel = "canonical";
      canonical.href = "https://smc.haak3.de/";
      if (!canonical.isConnected) document.head.append(canonical);
      document.querySelectorAll('link[rel="alternate"][hreflang], meta[name="robots"]').forEach((tag) => tag.remove());
    }
  }, [pathname, locale]);
  const modules = [
    { id: "photoPost" as const, label: t("module.photo"), icon: Camera },
    {
      id: "messenger" as const,
      label: t("module.messenger"),
      icon: MessageSquareText,
    },
    { id: "microblog" as const, label: t("module.microblog"), icon: PenLine },
  ];
  const moduleCopy: Record<
    ModuleType,
    { eyebrow: string; title: string; description: string; editorTitle: string }
  > = {
    photoPost: {
      eyebrow: t("photo.eyebrow"),
      title: t("photo.title"),
      description: t("photo.description"),
      editorTitle: t("photo.editorTitle"),
    },
    messenger: {
      eyebrow: t("messenger.eyebrow"),
      title: t("messenger.title"),
      description: t("messenger.description"),
      editorTitle: t("messenger.editorTitle"),
    },
    microblog: {
      eyebrow: t("microblog.eyebrow"),
      title: t("microblog.title"),
      description: t("microblog.description"),
      editorTitle: t("microblog.editorTitle"),
    },
  };

  const activeCopy = moduleCopy[activeModule];
  function selectModule(module: ModuleType) {
    setActiveModule(module);
    setMobileView("editor");
    setImageError(null);
    setExportError(null);
    setConfigStatus(null);
  }

  function handleModuleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    let nextIndex: number | null = null;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % modules.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + modules.length) % modules.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = modules.length - 1;
    }

    if (nextIndex === null) return;

    event.preventDefault();
    selectModule(modules[nextIndex].id);
    moduleTabRefs.current[nextIndex]?.focus();
  }

  function isModuleChanged(module: ModuleType) {
    if (module === "photoPost") {
      return (
        JSON.stringify(photoPost) !==
          JSON.stringify(initialPhotoPost.current) ||
        Object.keys(photoImages).length > 0
      );
    }

    if (module === "messenger") {
      return (
        JSON.stringify(messenger) !==
          JSON.stringify(initialMessenger.current) ||
        messageDraft.text.trim() !== "" ||
        Object.keys(messengerImages).length > 0
      );
    }

    return (
      JSON.stringify(microblog) !== JSON.stringify(initialMicroblog.current) ||
      Object.keys(microblogImages).length > 0
    );
  }

  function resetActiveModule() {
    if (
      isModuleChanged(activeModule) &&
      !window.confirm(t("app.resetConfirm"))
    ) {
      return;
    }

    if (activeModule === "photoPost") {
      const next = getDefaultPhotoPost(locale);
      initialPhotoPost.current = next;
      updatePhotoPost(next, { force: true });
    } else if (activeModule === "messenger") {
      const next = getDefaultMessenger(locale);
      initialMessenger.current = next;
      updateMessenger(next, { force: true });
      resetMessageDraft();
    } else {
      const next = getDefaultMicroblog(locale);
      initialMicroblog.current = next;
      updateMicroblog(next, { force: true });
    }
    clearModuleImages(activeModule);
    setImageError(null);
    setExportError(null);
    setConfigStatus(null);
  }

  async function clearSavedData() {
    if (!window.confirm(t("app.clearSavedConfirm"))) return;
    try {
      await clearSession();
    } catch {
      setConfigStatus({ type: "error", message: t("app.clearSavedError") });
      return;
    }
    const nextPhoto = getDefaultPhotoPost(locale);
    initialPhotoPost.current = nextPhoto;
    setPhotoPost(nextPhoto);
    const nextMessenger = getDefaultMessenger(locale);
    initialMessenger.current = nextMessenger;
    setMessenger(nextMessenger);
    resetMessageDraft();
    const nextMicroblog = getDefaultMicroblog(locale);
    initialMicroblog.current = nextMicroblog;
    setMicroblog(nextMicroblog);
    clearModuleImages("photoPost");
    clearModuleImages("messenger");
    clearModuleImages("microblog");
    setImageError(null);
    setExportError(null);
    setConfigStatus({ type: "success", message: t("app.clearedSaved") });
  }

  async function applyAppUpdate() {
    setUpdateError(false);
    if (!(await flushPendingSave())) {
      setUpdateError(true);
      return;
    }
    refreshApp();
  }

  function dismissOrientation() {
    setOrientationDismissed(true);
    try {
      window.localStorage.setItem(orientationStorageKey, "true");
    } catch {
      // The hint is dismissible for this render even if persistence is blocked.
    }
  }

  function renderEditor() {
    if (activeModule === "photoPost") {
      return (
        <PhotoPostEditor
          key={imageGeneration.photoPost}
          images={photoImages}
          onChange={updatePhotoPost}
          onCommentImageChange={(postId, itemId, image) =>
            setPhotoMapImage(postId, "commentImages", itemId, image)
          }
          onImageError={setImageError}
          onImagesRemoved={removePhotoImages}
          onMediaImageChange={(postId, mediaId, image) =>
            setPhotoMapImage(postId, "media", mediaId, image)
          }
          onPostRemoved={removePhotoPostImages}
          onProfileImageChange={(postId, image) => setPhotoImage(postId, image)}
          value={photoPost}
        />
      );
    }

    if (activeModule === "messenger") {
      return (
        <MessengerEditor
          key={imageGeneration.messenger}
          draft={messageDraft}
          onDraftChange={setMessageDraft}
          images={messengerImages}
          onChange={updateMessenger}
          onImageError={setImageError}
          onProfileImageChange={setMessengerImage}
          value={messenger}
        />
      );
    }

    return (
      <MicroblogEditor
        key={imageGeneration.microblog}
        images={microblogImages}
        onChange={setMicroblog}
        onCommentImageChange={setMicroblogCommentImage}
        onImageError={setImageError}
        onImagesRemoved={removeMicroblogImages}
        onPostRemoved={removeMicroblogPostImage}
        onProfileImageChange={setMicroblogProfileImage}
        value={microblog}
      />
    );
  }

  function renderPreview() {
    if (activeModule === "photoPost") {
      return (
        <PhotoPostPreview
          images={photoImages}
          onActiveMediaChange={(postId, mediaId) =>
            setPhotoPost((current) => ({
              ...current,
              posts: current.posts.map((post) =>
                post.id === postId ? { ...post, activeMediaId: mediaId } : post,
              ),
            }))
          }
          onPostSelect={(activePostId) => {
            setPhotoPost((current) => ({ ...current, activePostId }));
            setMobileView("editor");
          }}
          value={photoPost}
        />
      );
    }

    if (activeModule === "messenger") {
      return <MessengerPreview images={messengerImages} value={messenger} />;
    }

    return (
      <MicroblogPreview
        images={microblogImages}
        onPostSelect={(activePostId) => {
          setMicroblog((current) => ({ ...current, activePostId }));
          setMobileView("editor");
        }}
        value={microblog}
      />
    );
  }

  return (
    <div className="app" onClickCapture={navigateInternal} inert={preparingReload}>
      <a
        className="skip-link"
        href={pathname === "/" ? "#workspace" : "#content-title"}
      >
        {t("app.skip")}
      </a>
      <AppHeader onLocaleChange={changeLocale} onOpenTeacherInfo={() => setTeacherInfoOpen(true)} />
      {pathname === "/" && <EducationNotice />}
      {updateAvailable && (
        <div className="status status--success status--action" role="status">
          <span>{t("app.updateAvailable")}</span>
          <button
            className="button button--secondary"
            onClick={() => void applyAppUpdate()}
            type="button"
          >
            {t("app.updateNow")}
          </button>
        </div>
      )}
      {(updateError || reloadBlocked) && (
        <div className="status status--error status--action" role="alert">
          <span>{t("app.updateSaveFailed")}</span>
          {messageDraft.text.trim() ? <span>{t("messenger.draftHint")}</span> : <button className="button button--secondary" type="button"
            disabled={projectOperation !== null} onClick={() => void handleProjectDownload()}>
            {t("app.backupProject")}
          </button>}
        </div>
      )}

      {pathname === "/verifizieren" ? (
        <Suspense fallback={<p role="status">{t("app.loading")}</p>}>
          <VerificationPage />
        </Suspense>
      ) : pathname === "/kontakt" ? (
        <ContactPage />
      ) : pathname !== "/" ? (
        <Suspense fallback={<p role="status">{t("app.loading")}</p>}>
          <ContentRoute pathname={pathname} />
        </Suspense>
      ) : null}
      <main hidden={pathname !== "/"} id="workspace" tabIndex={-1}>
        {sessionSaveError && (
          <div className="status status--error status--action" role="alert">
            <span>{t("app.sessionSaveError")}</span>
            <button
              className="button button--secondary"
              type="button"
              disabled={projectOperation !== null}
              onClick={() => void handleProjectDownload()}
            >
              {t("app.backupProject")}
            </button>
          </div>
        )}
        <section className="intro">
          <div>
            <h1>{homeCopy[locale].heading}</h1>
          </div>
        </section>
        <p className="visually-hidden" role="status">{exportCompleted ? t("app.exportCompleted") : ""}</p>

        {!orientationDismissed && (
          <aside
            aria-label={t("orientation.label")}
            className="orientation-strip"
          >
            <strong>{t("orientation.title")}</strong>
            <ol>
              <li>
                <span>1</span>
                {t("orientation.step1")}
              </li>
              <li>
                <span>2</span>
                {t("orientation.step2")}
              </li>
              <li>
                <span>3</span>
                {t("orientation.step3")}
              </li>
              <li>
                <span>4</span>
                {t("orientation.step4")}
              </li>
            </ol>
            <button
              aria-label={t("orientation.dismiss")}
              className="orientation-strip__close"
              onClick={dismissOrientation}
              type="button"
            >
              <X aria-hidden="true" size={22} />
            </button>
          </aside>
        )}

        <nav
          aria-label={t("app.format")}
          className="module-tabs"
          role="tablist"
        >
          {modules.map(({ id, label, icon: Icon }, index) => (
            <button
              aria-controls="module-panel"
              aria-selected={id === activeModule}
              className={
                id === activeModule
                  ? "module-tab module-tab--active"
                  : "module-tab"
              }
              id={`module-tab-${id}`}
              key={id}
              onClick={() => selectModule(id)}
              onKeyDown={(event) => handleModuleKeyDown(event, index)}
              ref={(element) => {
                moduleTabRefs.current[index] = element;
              }}
              role="tab"
              tabIndex={id === activeModule ? 0 : -1}
              type="button"
            >
              <Icon aria-hidden="true" size={19} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div aria-label={t("app.view")} className="mobile-view-toggle">
          <button
            aria-pressed={mobileView === "editor"}
            onClick={() => setMobileView("editor")}
            type="button"
          >
            {t("app.edit")}
          </button>
          <button
            aria-pressed={mobileView === "preview"}
            onClick={() => setMobileView("preview")}
            type="button"
          >
            {t("app.preview")}
          </button>
        </div>

        {configStatus && (
          <p
            className={`status status--${configStatus.type}`}
            role={configStatus.type === "error" ? "alert" : "status"}
          >
            {configStatus.message}
          </p>
        )}
        <section
          aria-labelledby={`module-tab-${activeModule}`}
          className="workspace"
          id="module-panel"
          role="tabpanel"
        >
          <div
            className={`editor-panel ${
              mobileView === "editor" ? "mobile-panel--active" : ""
            }`}
          >
            <div className="panel-heading">
              <div>
                <h2>{activeCopy.editorTitle}</h2>
              </div>
              <button
                className="icon-button"
                onClick={resetActiveModule}
                title={t("app.reset")}
                type="button"
              >
                <RotateCcw aria-hidden="true" size={18} />
                <span className="visually-hidden">{t("app.reset")}</span>
              </button>
            </div>

            {imageError && (
              <p className="status status--error" role="alert">
                {imageError}
              </p>
            )}

            {renderEditor()}
          </div>

          <div
            className={`preview-panel ${
              mobileView === "preview" ? "mobile-panel--active" : ""
            }`}
          >
            <div className="preview-panel__header">
              <div>
                <strong>{t("app.livePreview")}</strong>
                <p>{t("app.localRender")}</p>
              </div>
              <span className="live-indicator">
                <span />
                {t("app.live")}
              </span>
            </div>

            <div className={`preview-stage preview-stage--${activeModule}`}>
              <div className="export-wrapper" ref={previewRef}>
                {renderPreview()}
              </div>
            </div>

            <div className="action-bar">
              <div className="action-group">
                <span>{t("app.project")}</span>
                <button
                  aria-busy={projectOperation === "loading"}
                  className="button button--secondary button--icon-only"
                  disabled={projectOperation !== null}
                  onClick={() => configInputRef.current?.click()}
                  title={t("app.load")}
                  type="button"
                >
                  <FileUp aria-hidden="true" size={17} />
                  <span className="visually-hidden">
                    {projectOperation === "loading"
                      ? t("app.loading")
                      : t("app.load")}
                  </span>
                </button>
                <input
                  accept=".smc,.json,application/zip,application/json"
                  className="visually-hidden"
                  onChange={handleProjectUpload}
                  ref={configInputRef}
                  type="file"
                />
                <button
                  aria-busy={projectOperation === "saving"}
                  className="button button--secondary button--icon-only"
                  disabled={projectOperation !== null}
                  onClick={() => void handleProjectDownload()}
                  title={t("app.save")}
                  type="button"
                >
                  <FileDown aria-hidden="true" size={17} />
                  <span className="visually-hidden">
                    {projectOperation === "saving"
                      ? t("app.saving")
                      : t("app.save")}
                  </span>
                </button>
                <button
                  className="button button--secondary button--icon-only"
                  disabled={projectOperation !== null}
                  onClick={() => void clearSavedData()}
                  title={t("app.clearSavedHint")}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={17} />
                  <span className="visually-hidden">{t("app.clearSaved")}</span>
                </button>
              </div>
              <div className="action-group action-group--history">
                <button
                  className="button button--secondary button--icon-only"
                  disabled={!editorHistory.canUndo}
                  onClick={() => editorHistory.undo()}
                  title={t("app.undo")}
                  type="button"
                >
                  <Undo2 aria-hidden="true" size={17} />
                  <span className="visually-hidden">{t("app.undo")}</span>
                </button>
                <button
                  className="button button--secondary button--icon-only"
                  disabled={!editorHistory.canRedo}
                  onClick={() => editorHistory.redo()}
                  title={t("app.redo")}
                  type="button"
                >
                  <Redo2 aria-hidden="true" size={17} />
                  <span className="visually-hidden">{t("app.redo")}</span>
                </button>
              </div>
              <div
                aria-label={t("app.export")}
                className="action-group action-group--export"
                ref={exportFocusRef}
                tabIndex={-1}
              >
                <div className="export-menu" ref={exportMenuRef}>
                  <button
                    aria-busy={exporting !== null}
                    aria-controls={exportMenuOpen ? exportMenuId : undefined}
                    aria-expanded={exportMenuOpen}
                    aria-haspopup="menu"
                    className="button button--primary"
                    disabled={exporting !== null}
                    onClick={() => setExportMenuOpen((open) => !open)}
                    onKeyDown={handleExportTriggerKeyDown}
                    ref={exportTriggerRef}
                    type="button"
                  >
                    <Download aria-hidden="true" size={17} />
                    {exporting ? t("app.creating") : t("app.export")}
                  </button>
                  {exportMenuOpen && (
                    <div
                      aria-label={t("app.export")}
                      className="export-menu__panel"
                      id={exportMenuId}
                      onKeyDown={handleExportMenuKeyDown}
                      role="menu"
                    >
                      {exportFormats.map((format) => (
                        <button
                          aria-label={`${t("app.export")} ${format.label}`}
                          className="export-menu__item"
                          disabled={exporting !== null}
                          key={format.id}
                          onClick={() => chooseExport(format.id)}
                          role="menuitem"
                          tabIndex={-1}
                          type="button"
                        >
                          {format.label === "PDF" ? (
                            <FileDown aria-hidden="true" size={17} />
                          ) : (
                            <Download aria-hidden="true" size={17} />
                          )}
                          {format.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            {exportError && (
              <div className="status status--error status--action" role="alert">
                <span>{exportError}</span>
                <button
                  className="button button--secondary"
                  onClick={() => void resetAppVersion()}
                  type="button"
                >
                  {t("app.refreshApp")}
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      <AppFooter />
      <TeacherInfoDialog
        onClose={() => setTeacherInfoOpen(false)}
        open={teacherInfoOpen}
      />
      <ExportNoticeDialog
        format={pendingExport}
        onCancel={cancelExport}
        onConfirm={confirmExport}
        open={pendingExport !== null}
        requiresConsent={exportConsentRequired}
      />
    </div>
  );
}

function EditorGate() {
  const state = useEditorLock();
  const { locale, setLocale, t } = useTranslation();
  const [teacherOpen, setTeacherOpen] = useState(false);
  if (state === "ready") return <AppContent />;
  return <div className="app">
    <AppHeader onLocaleChange={setLocale} onOpenTeacherInfo={() => setTeacherOpen(true)} />
    <main className="content-shell">
      <article className="markdown-page">
        <h1>SocialMediaCreator</h1>
        <p role="status">{t(state === "waiting" ? "app.editorWaiting" : "app.editorUnavailable")}</p>
        <p>{homeCopy[locale].introduction}</p>
      </article>
    </main>
    <AppFooter />
    <TeacherInfoDialog open={teacherOpen} onClose={() => setTeacherOpen(false)} />
  </div>;
}

function PublicApp() {
  const { setLocale, t } = useTranslation();
  const { updateAvailable, refreshApp } = usePwaUpdate();
  const [teacherOpen, setTeacherOpen] = useState(false);
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  function changeLocale(nextLocale: Locale) {
    const page = resolvePublicPath(pathname);
    if (page) {
      window.location.assign(localizedPath(page.page.legacy, nextLocale));
    } else setLocale(nextLocale);
  }
  return <div className="app">
    <a className="skip-link" href="#content-title">{t("app.skip")}</a>
    <AppHeader onLocaleChange={changeLocale} onOpenTeacherInfo={() => setTeacherOpen(true)} />
    {updateAvailable && <div className="status status--success status--action" role="status">
      <span>{t("app.updateAvailable")}</span>
      <button className="button button--secondary" type="button" onClick={() => void refreshApp()}>
        {t("app.updateNow")}
      </button>
    </div>}
    <Suspense fallback={<p role="status">{t("app.loading")}</p>}>
      {pathname === "/verifizieren" ? <VerificationPage /> : pathname === "/kontakt" ? <ContactPage /> : <ContentRoute pathname={pathname} />}
    </Suspense>
    <AppFooter />
    <TeacherInfoDialog open={teacherOpen} onClose={() => setTeacherOpen(false)} />
  </div>;
}

export function App() {
  return (
    <LocaleProvider>
      {(window.location.pathname.replace(/\/+$/, "") || "/") === "/" ? <EditorGate /> : <PublicApp />}
    </LocaleProvider>
  );
}
