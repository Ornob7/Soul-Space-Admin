export default function BounceLoader() {
  return (
    <div className="w-screen h-screen flex fixed inset-0 z-50 items-center justify-center space-x-2">
      <div className="bg-primary h-5 w-5 animate-bounce rounded-full [animation-delay:-0.3s]"></div>
      <div className="bg-primary h-5 w-5 animate-bounce rounded-full [animation-delay:-0.13s]"></div>
      <div className="bg-primary h-5 w-5 animate-bounce rounded-full"></div>
    </div>
  );
}