const positionPicker = (trigger, picker, property = "left") => {
  const viewportWidth =
    document.documentElement.clientWidth || window.innerWidth;
  const left = Math.max(
    0,
    Math.min(trigger.getBoundingClientRect().right, viewportWidth),
  );
  picker.style.setProperty(property, `${left}px`);
};

export const createPickerController = ({
  trigger,
  picker,
  isOpen,
  onOpen,
  onClose,
  outsideBoundary = null,
  positionProperty = "left",
}) => {
  const position = () => {
    if (isOpen()) positionPicker(trigger, picker, positionProperty);
  };

  trigger.addEventListener("click", () => {
    if (isOpen()) onClose();
    else onOpen();
  });

  document.addEventListener("keydown", (event) => {
    if (!isOpen() || event.key !== "Escape") return;
    event.preventDefault();
    onClose();
  });

  if (outsideBoundary) {
    document.addEventListener("mousedown", (event) => {
      if (isOpen() && !outsideBoundary.contains(event.target)) {
        onClose({ restoreFocus: false });
      }
    });
  }

  window.addEventListener("resize", position);
  window.addEventListener("scroll", position, true);

  return { position };
};
