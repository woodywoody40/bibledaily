import DateTimePicker from '@react-native-community/datetimepicker';

export interface AppDateTimePickerProps {
    visible: boolean;
    value: Date;
    mode: 'time' | 'date';
    onChange: (date: Date) => void;
    onClose: () => void;
}

export default function AppDateTimePicker({
    visible,
    value,
    mode,
    onChange,
    onClose,
}: AppDateTimePickerProps) {
    if (!visible) return null;

    return (
        <DateTimePicker
            value={value}
            mode={mode}
            is24Hour
            display="default"
            onChange={(_, date) => {
                onClose();
                if (date) onChange(date);
            }}
        />
    );
}
