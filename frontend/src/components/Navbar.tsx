export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-8 py-6">
      <div>
        <h1 className="text-3xl font-bold text-green-700">
          HarvestIQ
        </h1>

        <p className="text-gray-500">
          The AI companion every farmer needs.
        </p>
      </div>

      <img
        src="https://ui-avatars.com/api/?name=C"
        className="w-12 h-12 rounded-full"
      />
    </nav>
  );
}