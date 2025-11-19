import { Close } from "@mui/icons-material";
import { IconButton } from "@mui/material";
import React from "react";
import formatCurrency from "../../../../util/formatCurrency";

const SelectedServiceList = ({ services, handleRemoveService }) => {
  return (
    <div className="space-y-2 my-5">
      {services.map((item) => (
        <div key={item.id} className="py-2 px-4 rounded-md bg-slate-100 flex justify-between items-center">
          <h1 className="font-thin">{item.name}</h1>
          {/* Price is stored in dollars, formatCurrency expects dollars */}
          <p>{formatCurrency(item.price)}</p>
          <IconButton onClick={() => handleRemoveService(item.id)}>
            <Close />
          </IconButton>
        </div>
      ))}
    </div>
  );
};

export default SelectedServiceList;
