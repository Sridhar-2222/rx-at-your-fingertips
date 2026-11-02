const p = (en: string, te: string) => ({ en, te });
export const tradeExportUi = {
  order: p("Download order (Excel / CSV)", "ఆర్డర్ డౌన్‌లోడ్ (Excel / CSV)"),
  bill: p("Download invoice", "ఇన్వాయిస్ డౌన్‌లోడ్"),
  downloading: p("Preparing download…", "డౌన్‌లోడ్ సిద్ధం చేస్తోంది…"),
  hint: p(
    "Download on this phone or open the same account on a computer to download there.",
    "ఈ ఫోన్‌లో డౌన్‌లోడ్ చేయండి లేదా కంప్యూటర్‌లో అదే ఖాతా తెరిచి అక్కడ డౌన్‌లోడ్ చేయండి.",
  ),
  failed: p("Download failed. Try again.", "డౌన్‌లోడ్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
};
