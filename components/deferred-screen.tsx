'use client';
import {Component,Suspense,type ReactNode} from 'react';
import {useI18n} from './i18n';

export class ScreenBoundary extends Component<{children:ReactNode;fallback:ReactNode;resetKey:string},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidUpdate(previous:Readonly<{resetKey:string}>){if(previous.resetKey!==this.props.resetKey&&this.state.failed)this.setState({failed:false});}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}
export function ScreenLoading(){const {t}=useI18n();return <p className="screen-loading" role="status">{t('화면을 불러오는 중입니다.')}</p>;}
export function ScreenUnavailable(){const {t}=useI18n();return <section className="screen-unavailable" role="alert"><p>{t('화면을 불러오지 못했습니다. 다시 불러와 주세요.')}</p><button className="button secondary" type="button" onClick={()=>window.location.reload()}>{t('화면 다시 불러오기')}</button></section>;}
export default function DeferredScreen({children,resetKey,loadingFallback,errorFallback}:{children:ReactNode;resetKey:string;loadingFallback?:ReactNode;errorFallback?:ReactNode}){return <ScreenBoundary resetKey={resetKey} fallback={errorFallback??<ScreenUnavailable/>}><Suspense fallback={loadingFallback??<ScreenLoading/>}>{children}</Suspense></ScreenBoundary>;}
