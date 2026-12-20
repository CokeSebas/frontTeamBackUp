export function analyticsPage({ origin, pathname }, referrer) {
  return {
    page_path: pathname,
    page_location: origin + pathname,
    page_referrer: referrer ? new URL(referrer).origin : '',
  };
}

export function analyticsConfig(location, referrer) {
  return { send_page_view: false, ...analyticsPage(location, referrer) };
}
