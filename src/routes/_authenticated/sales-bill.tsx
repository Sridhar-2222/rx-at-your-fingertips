import { createFileRoute } from '@tanstack/react-router';
import { ChemistCaptureWorkspace } from '@/components/chemist-capture/workspace';
import { BillReadTest } from '@/components/bill-read-test';
export const Route=createFileRoute('/_authenticated/sales-bill')({
 head:()=>({meta:[{title:"Handwritten sales bill — Rx Fingertip"},{name:'description',content:'Private chemist photos, review and separately confirmed details.'},{property:'og:title',content:"Handwritten sales bill — Rx Fingertip"},{property:'og:description',content:'Photo originals stay private; recording requires a separate details check.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <><BillReadTest/><ChemistCaptureWorkspace kind="sale"/></>,
});
