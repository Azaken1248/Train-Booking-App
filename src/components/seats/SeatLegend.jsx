function SeatLegend() {
  const legendItems = [
    { label: "Available", className: "bg-[#2adf72]" },
    { label: "Selected", className: "bg-[#5b44ea]" },
    { label: "Booked", className: "bg-[#2d3a58]" },
  ];

  return (
    <div className="flex flex-wrap items-center justify-end gap-4 text-xs text-gray-400">
      {legendItems.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-full ${item.className}`}></span>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export default SeatLegend;
