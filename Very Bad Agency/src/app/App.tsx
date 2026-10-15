import React, { useEffect } from "react";
import { RouterProvider } from 'react-router';
import { router } from './routes';
import { applyPageSeo } from '../seo/metadata';

const App = () => {
  useEffect(() => {
    let pathname = router.state.location.pathname;
    applyPageSeo(pathname);
    return router.subscribe(state => {
      if (state.location.pathname !== pathname) {
        pathname = state.location.pathname;
        applyPageSeo(pathname);
      }
    });
  }, []);
  return <RouterProvider router={router} />;
};

export default App;
