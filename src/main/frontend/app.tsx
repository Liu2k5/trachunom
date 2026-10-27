import { RouterProvider } from 'react-router';
import { router } from './routes.js';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from './auth.js';
import { initTheme } from 'Frontend/utils/themeUtils';

// Áp dụng giao diện sáng/tối đã lưu trước khi vẽ trang để tránh nháy màu
initTheme();

const outlet = document.getElementById('outlet');
if (outlet) {
    createRoot(outlet).render(
        <AuthProvider>
            <RouterProvider router={router} />
        </AuthProvider>
    );
}
