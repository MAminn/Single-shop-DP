import React, { Suspense } from "react";

export type LazyTemplate = React.FC<any> & { preload: () => Promise<void> };

/**
 * A template whose code is downloaded only when it is used.
 *
 * Unlike React.lazy, once `preload()` has resolved the component renders
 * straight away without suspending. That is what lets the server render it and
 * the browser hydrate that HTML without a loading flash.
 */
export function lazyTemplate(
  load: () => Promise<React.ComponentType<any>>,
): LazyTemplate {
  let Loaded: React.ComponentType<any> | null = null;
  let pending: Promise<void> | null = null;
  let failure: unknown = null;

  const preload = () => {
    pending ??= load().then(
      (component) => {
        Loaded = component;
        failure = null;
      },
      (error) => {
        failure = error;
        pending = null;
        throw error;
      },
    );
    return pending;
  };

  const Inner = (props: any) => {
    if (Loaded) return <Loaded {...props} />;
    // Throw a failed download to the error boundary instead of retrying forever
    if (failure) throw failure;
    throw preload();
  };

  const Template = ((props: any) => (
    <Suspense fallback={<div className='min-h-[50vh]' />}>
      <Inner {...props} />
    </Suspense>
  )) as LazyTemplate;
  Template.preload = preload;

  return Template;
}
