import { useNavigate } from "react-router-dom";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background grid-bg flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-display font-bold text-foreground mb-4">404</h1>
        <p className="text-muted-foreground mb-6">Page not found</p>
        <button
          onClick={() => navigate("/")}
          className="px-4 py-2 rounded-md bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 font-display text-sm uppercase"
        >
          Go Home
        </button>
      </div>
    </div>
  );
};

export default NotFound;
