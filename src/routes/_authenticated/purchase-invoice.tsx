import { createFileRoute } from '@tanstack/react-router';
import { ChemistCaptureWorkspace } from '@/components/chemist-capture/workspace';
export const Route=createFileRoute('/_authenticated/purchase-invoice')({
 head:()=>({meta:[{title:"Purchase invoice — Rx Fingertip"},{name:'description',content:'Private chemist photos, review and separately confirmed details.'},{property:'og:title',content:"Purchase invoice — Rx Fingertip"},{property:'og:description',content:'Photo originals stay private; recording requires a separate details check.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <ChemistCaptureWorkspace kind="purchase"/>,
});
