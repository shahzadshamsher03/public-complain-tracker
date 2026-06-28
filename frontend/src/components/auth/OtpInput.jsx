/* eslint-disable react-hooks/set-state-in-effect */
import { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export default function OtpInput({ length = 6, value = '', onChange, disabled }) {
  const inputsRef = useRef([]);
  const [digits, setDigits] = useState(Array(length).fill(''));

  useEffect(() => {
    if (value) {
      setDigits(value.split('').concat(Array(length).fill('')).slice(0, length));
    }
  }, [value, length]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  const updateDigits = (newDigits) => {
    setDigits(newDigits);
    onChange?.(newDigits.join(''));
  };

  const handleChange = (index, val) => {
    if (!/^\d?$/.test(val)) return;
    const newDigits = [...digits];
    newDigits[index] = val;
    updateDigits(newDigits);
    if (val && index < length - 1) inputsRef.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    const newDigits = pasted.split('').concat(Array(length).fill('')).slice(0, length);
    updateDigits(newDigits);
    inputsRef.current[Math.min(pasted.length, length - 1)]?.focus();
  };

  return (
    <div className="flex justify-center gap-2 sm:gap-3">
      {digits.map((digit, index) => (
        <motion.input
          key={index}
          ref={(el) => { inputsRef.current[index] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
          className="h-12 w-10 rounded-xl border-2 border-[var(--color-border)] bg-[var(--color-surface)] text-center text-lg font-bold text-[var(--color-text)] outline-none transition-all focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 sm:h-14 sm:w-12"
        />
      ))}
    </div>
  );
}
