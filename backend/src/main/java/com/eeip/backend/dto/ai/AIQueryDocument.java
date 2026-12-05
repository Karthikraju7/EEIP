package com.eeip.backend.dto.ai;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AIQueryDocument {

    private String document_id;
    private int version;
}