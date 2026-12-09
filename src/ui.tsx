import {useEffect,useRef} from 'react';
import type {ReactNode,FormEvent} from 'react';
import {X,Info} from 'lucide-react';
export function Field({label,children,hint}:{label:string;children:ReactNode;hint?:string}){return <label className="field"><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;}
export function Notice({children,tone='info'}:{children:ReactNode;tone?:string}){return <div className={`notice ${tone}`}><Info size={18}/><div>{children}</div></div>;}
export function Modal({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){const ref=useRef<HTMLDialogElement>(null);useEffect(()=>{const el=ref.current!;const old=document.activeElement as HTMLElement;el.showModal();return()=>{el.close();old?.focus();};},[]);return <dialog ref={ref} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose();}}><div className="modal-head"><h2>{title}</h2><button className="icon" aria-label="Close dialog" onClick={onClose}><X/></button></div><div className="modal-body">{children}</div></dialog>;}
export function Form({children,onSubmit}:{children:ReactNode;onSubmit:(f:FormData)=>void}){return <form onSubmit={(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();onSubmit(new FormData(e.currentTarget));}}>{children}</form>;}
export function Empty({title,children}:{title:string;children?:ReactNode}){return <div className="empty"><div className="empty-icon"><Info size={26}/></div><h3>{title}</h3><p>{children}</p></div>;}
export const formatDate=(date:string,opts:Intl.DateTimeFormatOptions={day:'numeric',month:'short',year:'numeric'})=>new Date(date+'T12:00:00').toLocaleDateString('en-IN',opts);
