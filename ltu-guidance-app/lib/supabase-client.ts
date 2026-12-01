"use client";
import type { Session } from "@supabase/supabase-js";
import {studentAuth} from "./student-client";
const LEGACY="ltuGuidanceAdminSession";
const SHARED="ltu-student-preview-auth-v1";
export function getSession():Session|null {try{return JSON.parse(localStorage.getItem(SHARED)||"null");}catch{return null;}}
export async function restoreSession(){
 const auth=studentAuth().auth;
 const current=(await auth.getSession()).data.session;
 if(current){localStorage.removeItem(LEGACY);return current;}
 let old:Session|null=null;try{old=JSON.parse(localStorage.getItem(LEGACY)||"null");}catch{/* A corrupt old session is not reusable. */}
 if(!old?.access_token||!old.refresh_token){localStorage.removeItem(LEGACY);return null;}
 const {data,error}=await auth.setSession({access_token:old.access_token,refresh_token:old.refresh_token});
 localStorage.removeItem(LEGACY);
 return error?null:data.session;
}
export async function setSession(value:Session|null){if(value){const r=await studentAuth().auth.setSession(value);if(r.error)throw r.error;}else{const r=await studentAuth().auth.signOut({scope:"local"});if(r.error)throw r.error;}localStorage.removeItem(LEGACY);}
export async function signIn(email:string,password:string){const {data,error}=await studentAuth().auth.signInWithPassword({email,password});if(error)throw error;localStorage.removeItem(LEGACY);return data.session;}
export async function refreshSession(){return (await studentAuth().auth.refreshSession()).data.session;}
export async function apiFetch(input:RequestInfo|URL,init:RequestInit={}){
 let session=(await studentAuth().auth.getSession()).data.session;
 const headers=new Headers(init.headers);if(session)headers.set("Authorization","Bearer "+session.access_token);
 let r=await fetch(input,{...init,headers,cache:"no-store"});
 if(r.status===401&&session&&(session=await refreshSession())){headers.set("Authorization","Bearer "+session.access_token);r=await fetch(input,{...init,headers,cache:"no-store"});}
 return r;
}
export async function signOut(){await setSession(null);location.reload();}
export async function registerTeacher(email:string,password:string,data:{name:string;school:string;subjects:string}){const r=await studentAuth().auth.signUp({email,password,options:{data:{...data,requested_role:"guidance_teacher"}}});if(r.error)throw r.error;return {...r.data.session,user:r.data.user};}
export async function verifyEmail(email:string,code:string){const r=await studentAuth().auth.verifyOtp({email,token:code,type:"signup"});if(r.error)throw r.error;return r.data.session;}
