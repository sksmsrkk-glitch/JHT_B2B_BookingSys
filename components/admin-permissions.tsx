'use client';
import {createContext,useContext,useMemo} from 'react';
import {actionPermissions,type Permission} from '@/lib/permissions';
const Context=createContext<{permissions:Permission[];user:any}>({permissions:[],user:null});
export function AdminPermissionsProvider({user,children}:{user:any;children:React.ReactNode}){const value=useMemo(()=>({permissions:user?.permissions??[],user}),[user]);return <Context.Provider value={value}>{children}</Context.Provider>}
export function useAdminPermissions(){const {permissions,user}=useContext(Context),can=(p:Permission)=>permissions.includes(p);return {user,can,canAction:(action:string,method:string,input?:any)=>actionPermissions(action,method,input).every(can)};}
