
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
 import { ProductOverviewPage } from "./pages/ProductOverviewPage";
import { OverviewMockPage } from "./pages/OverviewMockPage";
import {DataSourcesPage} from "./pages/DataSourcesPage";

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
       
        {import.meta.env.DEV && <Route path="/" element={<OverviewMockPage />} />}
       
        <Route
          path="/product-versions"
          element={<ProductOverviewPage />}
        />
        
        <Route
          path="/data-sources"
          element={<DataSourcesPage />}
        />
        <Route path="*" element={<Navigate to="/product-versions" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
