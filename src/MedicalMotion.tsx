import {Activity,Check,HeartPulse,ShieldCheck} from 'lucide-react';

/** Decorative only: never represents a student's attendance or medical data. */
export function MedicalMotion(){
 return <div className="medical-motion" aria-hidden="true">
  <div className="medical-grid"/>
  <div className="medical-orbit orbit-one"><i/></div>
  <div className="medical-orbit orbit-two"><i/></div>
  <div className="medical-orbit orbit-three"><i/></div>
  <div className="medical-core"><div className="core-halo"/><HeartPulse size={54} strokeWidth={1.25}/></div>
  <span className="medical-spark spark-one">+</span><span className="medical-spark spark-two">+</span>
  <span className="medical-chip chip-one"><Check size={13}/>One class at a time</span>
  <span className="medical-chip chip-two"><ShieldCheck size={13}/>A little more clarity</span>
  <svg className="medical-ecg" viewBox="0 0 400 80"><path className="ecg-track" d="M0 42H90l14-12 15 27 19-49 23 62 16-28h223"/><path className="ecg-sweep" d="M0 42H90l14-12 15 27 19-49 23 62 16-28h223"/></svg>
  <span className="medical-caption"><Activity size={11}/>FIND YOUR OWN RHYTHM</span>
 </div>;
}
