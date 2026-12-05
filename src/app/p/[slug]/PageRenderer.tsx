"use client";

import { useEffect } from "react";
import Script from "next/script";
import { Render, type Data } from "@puckeditor/core";
import { puckConfig } from "@/puck/config";
import { themePuckConfig } from "@/puck/theme/config";
import { trackViewContent } from "@/lib/tracking";
import { StorefrontRuntimeProvider } from "@/puck/storefront/runtime";

export function PageRenderer({
  data,
  slug,
  headerData,
  footerData,
}: {
  data: Data;
  slug?: string;
  headerData?: Data | null;
  footerData?: Data | null;
}) {
  const rootProps = (
    data.root as
      | {
          props?: {
            title?: string;
            seoTitle?: string;
            metaPixelId?: string;
            gaMeasurementId?: string;
          };
        }
      | undefined
  )?.props;

  const metaPixelId = rootProps?.metaPixelId?.trim() || "";
  const gaMeasurementId = rootProps?.gaMeasurementId?.trim() || "";
  const pageName =
    rootProps?.seoTitle?.trim() || rootProps?.title?.trim() || slug || "Landing Page";

  useEffect(() => {
    if (!metaPixelId && !gaMeasurementId) return;

    const timer = window.setTimeout(() => {
      trackViewContent(
        { metaPixelId, gaMeasurementId },
        {
          contentName: pageName,
          contentIds: [slug || pageName],
          contentType: "product_group",
        }
      );
    }, 150);

    return () => window.clearTimeout(timer);
  }, [metaPixelId, gaMeasurementId, pageName, slug]);

  return (
    <StorefrontRuntimeProvider>
      {metaPixelId && (
        <>
          <Script
            id={`meta-pixel-${metaPixelId}`}
            strategy="afterInteractive"
          >{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${metaPixelId.replace(/'/g, "")}');fbq('track','PageView');`}</Script>
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${encodeURIComponent(metaPixelId)}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
        </>
      )}

      {gaMeasurementId && (
        <>
          <Script
            id={`ga4-src-${gaMeasurementId}`}
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`}
          />
          <Script
            id={`ga4-init-${gaMeasurementId}`}
            strategy="afterInteractive"
          >{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaMeasurementId.replace(/'/g, "")}');`}</Script>
        </>
      )}

      {headerData ? <Render config={themePuckConfig} data={headerData} /> : null}
      <Render config={puckConfig} data={data} />
      {footerData ? <Render config={themePuckConfig} data={footerData} /> : null}
    </StorefrontRuntimeProvider>
  );
}