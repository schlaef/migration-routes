import React from "react";
import { useTranslation } from "react-i18next";
import { compareWithAnalysis } from "../work-routes.js";
import { WORK_KIND_ICONS, findWorkView } from "../work-views.js";
import CategoryVideo from "./CategoryVideo.jsx";

const box = {
  backgroundColor: "var(--calcite-color-foreground-2, #f8f9fa)",
  padding: "0.75rem",
  borderRadius: "6px",
  fontSize: "0.85rem",
  lineHeight: "1.5"
};

const smallText = { margin: 0, fontSize: "0.8rem", lineHeight: "1.45", color: "var(--calcite-color-text-2)" };

function CategoryList({ categories, emptyKey }) {
  const { t } = useTranslation();
  if (categories.length === 0) return <span>{t(emptyKey)}</span>;
  return <span>{categories.map((category) => t(`workRoutes.categories.${category}`)).join(", ")}</span>;
}

function ExternalLink({ href, icon, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.8rem" }}
    >
      <calcite-icon icon={icon} scale="s" aria-hidden="true" />
      {children}
    </a>
  );
}

/**
 * Notice above a teacher's list: where it comes from, its check code, and problems while loading.
 */
function ListHeader({ group }) {
  const { t } = useTranslation();
  if (group.error) {
    return (
      <calcite-notice open kind="danger" icon="exclamation-mark-triangle" scale="s" width="full">
        <div slot="title">{t("workLists.view.errorTitle")}</div>
        <div slot="message">{t(`workLists.errors.${group.error}`, { defaultValue: t("workLists.errors.corrupt") })}</div>
      </calcite-notice>
    );
  }
  return (
    <calcite-notice open kind="warning" icon="user" scale="s" width="full">
      <div slot="title">{t("workLists.view.title")}</div>
      <div slot="message">
        <p style={{ margin: 0 }}>{t("workLists.view.origin")}</p>
        {group.checkCode && (
          <p style={{ margin: "0.35rem 0 0", display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
            {t("workLists.view.checkCode")}
            <strong style={{ fontFamily: "monospace", fontSize: "1rem", letterSpacing: "0.08em" }}>{group.checkCode}</strong>
          </p>
        )}
        {group.refsInApp > 0 && (
          <p style={{ margin: "0.35rem 0 0" }}>{t("workLists.view.refsInApp", { count: group.refsInApp })}</p>
        )}
        {group.masked > 0 && (
          <p style={{ margin: "0.35rem 0 0" }}>{t("workLists.view.masked", { count: group.masked })}</p>
        )}
        {group.skipped > 0 && (
          <p style={{ margin: "0.35rem 0 0" }}>{t("workLists.view.skipped", { count: group.skipped })}</p>
        )}
      </div>
    </calcite-notice>
  );
}

function WorkCard({ work, active, onSelect, showVideos }) {
  const { t } = useTranslation();
  const facts = [
    work.language && t("workLists.view.language", { language: work.language }),
    work.age && t("workLists.view.age", { age: work.age })
  ].filter(Boolean);
  const hasRoute = work.stations.length > 0;

  return (
    <calcite-card style={{ width: "100%" }}>
      <div slot="heading" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4rem" }}>
        <calcite-chip scale="s" appearance="outline-fill" icon={WORK_KIND_ICONS[work.kind] || "file"}>
          {t(`workLists.kinds.${work.kind}`, { defaultValue: t("workLists.kinds.other") })}
        </calcite-chip>
        <em style={{ fontSize: "0.95rem" }}>{work.title}</em>
      </div>
      {work.meta && <div slot="description">{work.meta}</div>}
      {facts.length > 0 && <p style={{ ...smallText, marginTop: "0.4rem" }}>{facts.join(" · ")}</p>}
      {work.summary && (
        <p style={{ fontSize: "0.85rem", lineHeight: "1.5", margin: "0.5rem 0", whiteSpace: "pre-line" }}>{work.summary}</p>
      )}
      {showVideos && work.videos.map((video) => <CategoryVideo key={`${video.videoId}-${video.start ?? 0}`} video={video} />)}
      {(work.trailerUrl || work.link) && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", margin: "0.25rem 0" }}>
          {work.trailerUrl && (
            <ExternalLink href={work.trailerUrl} icon="video-web">
              {t("workLists.view.trailerLink")}
            </ExternalLink>
          )}
          {work.link && (
            <ExternalLink href={work.link} icon="launch">
              {t("workLists.view.moreInfo", { domain: work.linkDomain })}
            </ExternalLink>
          )}
        </div>
      )}
      {hasRoute && (
        <div slot="footer-start">
          <calcite-button
            scale="s"
            appearance={active ? "outline" : "solid"}
            icon-start={active ? "view-hide" : "map"}
            onClick={() => onSelect(active ? null : work.key)}
          >
            {active ? t("workRoutes.hide") : t("workRoutes.show")}
          </calcite-button>
        </div>
      )}
    </calcite-card>
  );
}

/**
 * "Film & literature" tab: the app's works and teachers' lists (groups from buildWorkGroups).
 */
export default function WorkRoutes({ groups, analysis, selectedKey, onSelect, showVideos = true, showComparison = true }) {
  const { t } = useTranslation();
  const route = findWorkView(groups, selectedKey);
  const comparison = route && showComparison ? compareWithAnalysis(route, analysis) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <p style={{ margin: 0, fontSize: "0.85rem", lineHeight: "1.5" }}>{t("workRoutes.introduction")}</p>

      {groups.map((group) => (
        <div key={group.type === "app" ? "app" : `list-${group.index}`} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {group.type === "list" && <ListHeader group={group} />}
          {group.works.map((work) => (
            <WorkCard
              key={work.key}
              work={work}
              active={work.key === selectedKey}
              onSelect={onSelect}
              showVideos={showVideos}
            />
          ))}
        </div>
      ))}

      {route && (
        <>
          <div>
            <h4 style={{ margin: "0.25rem 0 0.5rem", fontSize: "0.95rem" }}>
              {t("workRoutes.stationsHeading", { title: route.title })}
            </h4>
            <ol style={{ margin: 0, paddingLeft: "1.4rem", fontSize: "0.85rem", lineHeight: "1.5" }}>
              {route.stations.map((station) => (
                <li key={station.key} style={{ marginBottom: "0.5rem" }}>
                  <strong>{station.name || t("workLists.view.stationNumber")}</strong>
                  {station.category !== "general" && (
                    <span style={{ color: "var(--calcite-color-text-2)" }}>
                      {" "}({t(`workRoutes.categories.${station.category}`)})
                    </span>
                  )}
                  {station.text && (
                    <>
                      <br />
                      <span style={{ whiteSpace: "pre-line" }}>{station.text}</span>
                    </>
                  )}
                  {showVideos && station.videos.map((video) => (
                    <CategoryVideo key={`${video.videoId}-${video.start ?? 0}`} video={video} />
                  ))}
                </li>
              ))}
            </ol>
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.75rem", color: "var(--calcite-color-text-2)" }}>
              {t("workRoutes.approximate")}
            </p>
          </div>

          {comparison && (
            <div style={box}>
              <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.95rem" }}>{t("workRoutes.comparisonHeading")}</h4>
              <p style={{ margin: "0 0 0.35rem" }}>
                <strong>{t("workRoutes.shared")}</strong> <CategoryList categories={comparison.shared} emptyKey="workRoutes.none" />
              </p>
              <p style={{ margin: "0 0 0.35rem" }}>
                <strong>{t("workRoutes.onlyWork")}</strong> <CategoryList categories={comparison.onlyWork} emptyKey="workRoutes.none" />
              </p>
              <p style={{ margin: 0 }}>
                <strong>{t("workRoutes.onlyOwn")}</strong> <CategoryList categories={comparison.onlyOwn} emptyKey="workRoutes.none" />
              </p>
            </div>
          )}

          {showComparison && (
            <div>
              <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.95rem" }}>{t("analysis.reflectionHeading")}</h4>
              <ol style={{ margin: 0, paddingLeft: "1.4rem", fontSize: "0.85rem", lineHeight: "1.5" }}>
                {route.questions.concat(t("workRoutes.generalQuestion")).map((question, index) => (
                  <li key={index} style={{ marginBottom: "0.4rem" }}>{question}</li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
    </div>
  );
}
